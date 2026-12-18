import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import {
  REVIEW_PHOTO_LIMIT,
  REVIEW_VIDEO_LIMIT,
  REVIEW_PHOTO_TYPES,
  REVIEW_VIDEO_TYPES,
} from "@/lib/review-media";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};
const PHOTO_MIME_TYPES = new Set<string>(REVIEW_PHOTO_TYPES);
const VIDEO_MIME_TYPES = new Set<string>(REVIEW_VIDEO_TYPES);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type UploadFile = {
  kind: "image" | "video";
  contentType: string;
  extension: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  if (!rateLimit(`review-uploads:${clientKey(request)}`, 5, 60_000)) {
    return NextResponse.json(
      { error: "Please wait a minute before preparing another upload." },
      { status: 429 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body) || !Array.isArray(body.files) || body.files.length < 1 || body.files.length > 4) {
    return NextResponse.json({ error: "Choose up to 3 photos and 1 video." }, { status: 400 });
  }

  const files: UploadFile[] = [];
  let photoCount = 0;
  let videoCount = 0;
  let totalSize = 0;

  for (const candidate of body.files) {
    if (!isRecord(candidate) || typeof candidate.kind !== "string" || typeof candidate.contentType !== "string" || typeof candidate.size !== "number" || !Number.isInteger(candidate.size) || candidate.size <= 0) {
      return NextResponse.json({ error: "Invalid media file details." }, { status: 400 });
    }

    if (candidate.kind === "image") {
      const extension = PHOTO_TYPES[candidate.contentType];
      if (!extension || !PHOTO_MIME_TYPES.has(candidate.contentType) || candidate.size > REVIEW_PHOTO_LIMIT || ++photoCount > 3) {
        return NextResponse.json(
          { error: "Choose up to 3 JPG, PNG, or WebP photos, 5 MB each." },
          { status: 400 },
        );
      }
      files.push({ kind: "image", contentType: candidate.contentType, extension });
    } else if (candidate.kind === "video") {
      const extension = VIDEO_TYPES[candidate.contentType];
      if (!extension || !VIDEO_MIME_TYPES.has(candidate.contentType) || candidate.size > REVIEW_VIDEO_LIMIT || ++videoCount > 1) {
        return NextResponse.json(
          { error: "Choose 1 MP4, WebM, or MOV video, up to 25 MB." },
          { status: 400 },
        );
      }
      files.push({ kind: "video", contentType: candidate.contentType, extension });
    } else {
      return NextResponse.json({ error: "Unsupported media type." }, { status: 400 });
    }
    totalSize += candidate.size;
  }

  if (totalSize > 40 * 1024 * 1024) {
    return NextResponse.json(
      { error: "The combined upload size cannot exceed 40 MB." },
      { status: 400 },
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Media uploads are temporarily unavailable." },
      { status: 503 },
    );
  }

  const reviewId = randomUUID();
  const uploads: { path: string; token: string; kind: "image" | "video" }[] = [];
  let photoIndex = 0;

  for (const file of files) {
    const filename = file.kind === "image"
      ? `photo-${++photoIndex}.${file.extension}`
      : `video.${file.extension}`;
    const path = `${reviewId}/${filename}`;
    const { data, error } = await admin.storage
      .from("review-media")
      .createSignedUploadUrl(path, { upsert: false });

    if (error) {
      console.error("Could not prepare customer review media upload:", error);
      return NextResponse.json(
        { error: "Could not prepare your media upload. Please try again." },
        { status: 500 },
      );
    }

    uploads.push({ path, token: data.token, kind: file.kind });
  }

  return NextResponse.json({ reviewId, uploads }, { status: 201 });
}

export async function DELETE(request: Request) {
  if (!rateLimit(`review-upload-cleanup:${clientKey(request)}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Please wait a minute before trying upload cleanup again." },
      { status: 429 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body) || typeof body.reviewId !== "string" || !UUID.test(body.reviewId)) {
    return NextResponse.json({ error: "Invalid upload cleanup request." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Media cleanup is temporarily unavailable." },
      { status: 503 },
    );
  }

  const { data: files, error: listError } = await admin.storage
    .from("review-media")
    .list(body.reviewId, { limit: 4 });

  if (listError) {
    console.error("Could not list temporary review uploads:", listError);
    return NextResponse.json(
      { error: "Could not clean up your media upload." },
      { status: 500 },
    );
  }

  const paths = files
    .filter((file) => file.name && !file.name.includes("/"))
    .map((file) => `${body.reviewId}/${file.name}`);

  if (paths.length > 0) {
    const { error: removeError } = await admin.storage
      .from("review-media")
      .remove(paths);
    if (removeError) {
      console.error("Could not remove temporary review uploads:", removeError);
      return NextResponse.json(
        { error: "Could not clean up your media upload." },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ cleaned: true });
}
