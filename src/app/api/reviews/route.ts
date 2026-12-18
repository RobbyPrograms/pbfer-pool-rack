import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type StoredMedia = { path: string; kind: "image" | "video" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStoredMedia(value: unknown): StoredMedia[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is StoredMedia =>
    isRecord(item) &&
    typeof item.path === "string" &&
    (item.kind === "image" || item.kind === "video"),
  );
}

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Reviews are temporarily unavailable." },
      { status: 503 },
    );
  }

  const { data, error } = await admin
    .from("reviews")
    .select("id, customer_name, rating, review_text, created_at, media")
    .eq("approved", true)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Could not load customer reviews:", error);
    return NextResponse.json(
      { error: "Could not load reviews right now." },
      { status: 500 },
    );
  }

  const reviews = (data ?? []).map((review) => ({
    ...review,
    media: readStoredMedia(review.media),
  }));
  const paths = reviews.flatMap((review) => review.media.map((item) => item.path));
  const signedUrls = new Map<string, string>();

  if (paths.length > 0) {
    const { data: signedMedia, error: signedError } = await admin.storage
      .from("review-media")
      .createSignedUrls(paths, 24 * 60 * 60);

    if (signedError) {
      console.error("Could not sign approved review media URLs:", signedError);
      return NextResponse.json(
        { error: "Could not load review media right now." },
        { status: 500 },
      );
    }

    for (const item of signedMedia) {
      const url = item.signedUrl ?? item.signedURL;
      if (item.path && url) {
        signedUrls.set(item.path, url);
      } else {
        console.error("Could not sign a review attachment:", item.error);
      }
    }
  }

  return NextResponse.json({
    reviews: reviews.map((review) => ({
      id: review.id,
      customer_name: review.customer_name,
      rating: review.rating,
      review_text: review.review_text,
      created_at: review.created_at,
      media: review.media.flatMap((item) => {
        const url = signedUrls.get(item.path);
        return url ? [{ kind: item.kind, url }] : [];
      }),
    })),
  });
}

export async function POST(request: Request) {
  if (!rateLimit(`reviews:${clientKey(request)}`, 3, 60_000)) {
    return NextResponse.json(
      { error: "Please wait a minute before submitting another review." },
      { status: 429 },
    );
  }

  const body: unknown = await request.json().catch(() => null);

  if (!isRecord(body)) {
    return NextResponse.json({ error: "Invalid review submission." }, { status: 400 });
  }

  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ error: "Invalid review submission." }, { status: 400 });
  }

  const customerName =
    typeof body.name === "string" ? body.name.trim() : "";
  const customerEmail =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const rating = body.rating;
  const reviewText =
    typeof body.review === "string" ? body.review.trim() : "";
  const reviewId = typeof body.reviewId === "string" ? body.reviewId : "";
  const rawMedia = body.media === undefined ? [] : body.media;

  if (customerName.length < 1 || customerName.length > 60) {
    return NextResponse.json(
      { error: "Enter a name between 1 and 60 characters." },
      { status: 400 },
    );
  }

  if (customerEmail.length > 254 || !EMAIL.test(customerEmail)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "Choose a rating from 1 to 5 stars." },
      { status: 400 },
    );
  }

  if (reviewText.length < 10 || reviewText.length > 2000) {
    return NextResponse.json(
      { error: "Reviews must be between 10 and 2,000 characters." },
      { status: 400 },
    );
  }

  if (!Array.isArray(rawMedia) || rawMedia.length > 4) {
    return NextResponse.json(
      { error: "Choose up to 3 photos and 1 video." },
      { status: 400 },
    );
  }

  const media: StoredMedia[] = [];
  let photoCount = 0;
  let videoCount = 0;
  const uniquePaths = new Set<string>();

  if (rawMedia.length > 0 && !UUID.test(reviewId)) {
    return NextResponse.json({ error: "Invalid review media upload." }, { status: 400 });
  }

  for (const item of rawMedia) {
    if (!isRecord(item) || typeof item.path !== "string" || typeof item.kind !== "string") {
      return NextResponse.json({ error: "Invalid review media upload." }, { status: 400 });
    }

    let kind: StoredMedia["kind"];
    if (
      item.kind === "image" &&
      new RegExp(`^${reviewId}/photo-[1-3]\\.(?:jpg|png|webp)$`, "i").test(item.path)
    ) {
      kind = "image";
      if (++photoCount > 3) {
        return NextResponse.json({ error: "Choose up to 3 photos." }, { status: 400 });
      }
    } else if (
      item.kind === "video" &&
      new RegExp(`^${reviewId}/video\\.(?:mp4|mov|webm)$`, "i").test(item.path)
    ) {
      kind = "video";
      if (++videoCount > 1) {
        return NextResponse.json({ error: "Choose no more than 1 video." }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: "Invalid review media upload." }, { status: 400 });
    }

    if (uniquePaths.has(item.path)) {
      return NextResponse.json({ error: "Invalid review media upload." }, { status: 400 });
    }
    uniquePaths.add(item.path);
    media.push({ path: item.path, kind });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Review submissions are temporarily unavailable." },
      { status: 503 },
    );
  }

  const { error } = await admin.from("reviews").insert({
    ...(media.length > 0 ? { id: reviewId } : {}),
    customer_name: customerName,
    customer_email: customerEmail,
    rating,
    review_text: reviewText,
    media,
  });

  if (error) {
    console.error("Could not save customer review:", error);
    if (media.length > 0) {
      const { error: cleanupError } = await admin.storage
        .from("review-media")
        .remove(media.map((item) => item.path));
      if (cleanupError) {
        console.error("Could not clean up uploaded review media:", cleanupError);
      }
    }
    return NextResponse.json(
      { error: "Could not save your review. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { message: "Thanks! Your review is waiting for approval before it appears." },
    { status: 201 },
  );
}
