"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type ReviewMedia = {
  kind: "image" | "video";
  url: string;
};

type Review = {
  id: string;
  customer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
  media: ReviewMedia[];
};

const EMPTY_SLOTS = [
  { kind: "Press", line: "Logo slot — drop a masthead here when they write it up." },
  { kind: "Early tester", line: "Feedback coming soon. We are not inventing quotes." },
  { kind: "League night", line: "A place for a real table photo. Later." },
];

export function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        const response = await fetch("/api/reviews", {
          signal: controller.signal,
        });
        const data = (await response.json()) as {
          reviews?: Review[];
          error?: string;
        };

        if (!response.ok || !Array.isArray(data.reviews)) {
          throw new Error(data.error || "Could not load reviews right now.");
        }

        setReviews(data.reviews);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error ? error.message : "Could not load reviews right now.",
          );
        }
      }
    }

    void loadReviews();
    return () => controller.abort();
  }, []);

  return (
    <>
      <h3 className="sr-only">Customer reviews</h3>
      {loadError ? (
        <p className="mt-8 text-sm text-paper-mute" role="status">{loadError}</p>
      ) : reviews === null ? (
        <p className="mt-8 text-sm text-paper-mute" role="status">Loading reviews…</p>
      ) : null}
      {(!reviews || reviews.length === 0) && (
        <p className="mt-4 max-w-lg text-paper-mute">
          Fake testimonials are worse than none. These are reserved seats.
        </p>
      )}
      {reviews && reviews.length > 0 ? (
        <div className="mt-12 grid gap-px bg-ink-line sm:grid-cols-3">
          {reviews.map((item) => (
            <article key={item.id} className="min-h-[180px] bg-ink-raised p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-[0.68rem] uppercase tracking-[0.2em] text-ember">
                  {item.customer_name}
                </h4>
                <span
                  className="text-ember"
                  role="img"
                  aria-label={`${item.rating} out of 5 stars`}
                >
                  {"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}
                </span>
              </div>
              <blockquote className="mt-6 whitespace-pre-wrap text-lg leading-snug text-paper-mute">
                {item.review_text}
              </blockquote>
              {item.media.length > 0 && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {item.media.map((attachment) => (
                    <div key={attachment.url} className="overflow-hidden">
                      {attachment.kind === "image" ? (
                        <Image
                          src={attachment.url}
                          alt={`Photo added by ${item.customer_name}`}
                          width={1200}
                          height={900}
                          unoptimized
                          className="h-56 w-full bg-ink object-contain"
                        />
                      ) : (
                        <video
                          src={attachment.url}
                          controls
                          playsInline
                          preload="metadata"
                          aria-label={`Video added by ${item.customer_name}`}
                          className="h-56 w-full bg-ink object-contain"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
              <time
                className="mt-4 block text-xs text-paper-mute"
                dateTime={item.created_at}
              >
                {new Date(item.created_at).toLocaleDateString()}
              </time>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-12 grid gap-px bg-ink-line sm:grid-cols-3">
          {EMPTY_SLOTS.map((slot) => (
            <article key={slot.kind} className="min-h-[180px] bg-ink-raised p-6">
              <p className="font-display text-[0.68rem] uppercase tracking-[0.2em] text-ember">
                {slot.kind}
              </p>
              <p className="mt-6 text-lg leading-snug text-paper-mute">
                {slot.line}
              </p>
            </article>
          ))}
        </div>
      )}
      <div className="mt-8">
        <Link href="/reviews/leave" className="ember-btn">
          Leave a Review
        </Link>
      </div>
    </>
  );
}
