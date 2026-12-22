"use client";

import { createClient } from "@supabase/supabase-js";
import { type ChangeEvent, type FormEvent, useRef, useState } from "react";
import {
  REVIEW_PHOTO_LIMIT,
  REVIEW_VIDEO_LIMIT,
  REVIEW_PHOTO_TYPES,
  REVIEW_VIDEO_TYPES,
  type ReviewMediaKind,
} from "@/lib/review-media";

const STAR_RATINGS = [1, 2, 3, 4, 5];
const PHOTO_ACCEPT = REVIEW_PHOTO_TYPES.join(",");
const VIDEO_ACCEPT = REVIEW_VIDEO_TYPES.join(",");
const PHOTO_MIME_TYPES = new Set<string>(REVIEW_PHOTO_TYPES);
const VIDEO_MIME_TYPES = new Set<string>(REVIEW_VIDEO_TYPES);

type UploadTicket = {
  path: string;
  token: string;
  kind: ReviewMediaKind;
};

export function ReviewSubmissionForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [review, setReview] = useState("");
  const [website, setWebsite] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [mediaError, setMediaError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [submitError, setSubmitError] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  function selectPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    const invalidFile = files.find(
      (file) =>
        !PHOTO_MIME_TYPES.has(file.type) || file.size > REVIEW_PHOTO_LIMIT,
    );

    if (files.length > 3) {
      setMediaError("Choose up to 3 photos.");
    } else if (invalidFile) {
      setMediaError("Photos must be JPG, PNG, or WebP files up to 5 MB each.");
    } else {
      setPhotos(files);
      setMediaError("");
    }
  }

  function selectVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    if (
      file &&
      (!VIDEO_MIME_TYPES.has(file.type) || file.size > REVIEW_VIDEO_LIMIT)
    ) {
      setMediaError("Video must be MP4, WebM, or MOV and no larger than 25 MB.");
      return;
    }
    setVideo(file);
    setMediaError("");
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating) {
      setSubmitError(true);
      setMessage("Choose a star rating before submitting.");
      return;
    }
    if (mediaError) {
      setSubmitError(true);
      setMessage(mediaError);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(false);
    setMessage("");
    let reviewId: string | undefined;

    try {
      const selectedFiles = [
        ...photos.map((file) => ({ file, kind: "image" as const })),
        ...(video ? [{ file: video, kind: "video" as const }] : []),
      ];
      let media: { path: string; kind: ReviewMediaKind }[] = [];

      if (selectedFiles.length > 0) {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (!supabaseUrl || !supabaseAnonKey) {
          throw new Error("Media uploads are not configured. Please try again later.");
        }

        const uploadResponse = await fetch("/api/reviews/uploads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            files: selectedFiles.map(({ file, kind }) => ({
              kind,
              contentType: file.type,
              size: file.size,
            })),
          }),
        });
        const uploadData = (await uploadResponse.json()) as {
          reviewId?: string;
          uploads?: UploadTicket[];
          error?: string;
        };
        if (!uploadResponse.ok) {
          throw new Error(uploadData.error || "Could not prepare your media upload.");
        }
        if (
          typeof uploadData.reviewId !== "string" ||
          !Array.isArray(uploadData.uploads) ||
          uploadData.uploads.length !== selectedFiles.length
        ) {
          throw new Error("The media upload service returned an unexpected response.");
        }

        reviewId = uploadData.reviewId;
        const supabase = createClient(supabaseUrl, supabaseAnonKey);
        for (const [index, upload] of uploadData.uploads.entries()) {
          const { error } = await supabase.storage
            .from("review-media")
            .uploadToSignedUrl(upload.path, upload.token, selectedFiles[index].file, {
              contentType: selectedFiles[index].file.type,
              upsert: false,
            });
          if (error) {
            throw new Error(`Could not upload ${selectedFiles[index].file.name}.`);
          }
        }

        media = uploadData.uploads.map(({ path, kind }) => ({ path, kind }));
      }

      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, rating, review, website, reviewId, media }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Could not submit your review.");
      }
      if (typeof data.message !== "string") {
        throw new Error("The review service returned an unexpected response.");
      }

      setMessage(data.message);
      setName("");
      setEmail("");
      setRating(null);
      setReview("");
      setWebsite("");
      setPhotos([]);
      setVideo(null);
      if (photoInput.current) photoInput.current.value = "";
      if (videoInput.current) videoInput.current.value = "";
    } catch (error) {
      if (reviewId) {
        try {
          const cleanupResponse = await fetch("/api/reviews/uploads", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reviewId }),
          });
          if (!cleanupResponse.ok) {
            console.error("Could not clean up an incomplete review media upload.");
          }
        } catch (cleanupError) {
          console.error("Could not clean up an incomplete review media upload:", cleanupError);
        }
      }
      setSubmitError(true);
      setMessage(
        error instanceof Error ? error.message : "Could not submit your review.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="mt-5 grid gap-4" onSubmit={submitReview}>
      <label className="grid gap-2 text-sm text-paper">
        Name shown with your review
        <input
          autoComplete="name"
          maxLength={60}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="border border-ink-line bg-ink px-3 py-3 text-paper outline-none focus:border-ember"
        />
      </label>

      <label className="grid gap-2 text-sm text-paper">
        Email (kept private)
        <input
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="border border-ink-line bg-ink px-3 py-3 text-paper outline-none focus:border-ember"
        />
        <span className="text-xs text-paper-mute">
          Used to verify your order if needed; it will never be published.
        </span>
      </label>

      <fieldset>
        <legend className="text-sm text-paper">Your rating</legend>
        <div className="mt-2 flex gap-2">
          {STAR_RATINGS.map((value) => (
            <button
              key={value}
              type="button"
              disabled={isSubmitting}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              aria-pressed={rating === value}
              onClick={() => setRating(value)}
              className={`text-3xl leading-none ${rating !== null && value <= rating ? "text-ember" : "text-paper-mute"}`}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>

      <label className="grid gap-2 text-sm text-paper">
        Your review
        <textarea
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          value={review}
          onChange={(event) => setReview(event.target.value)}
          className="resize-y border border-ink-line bg-ink px-3 py-3 text-paper outline-none focus:border-ember"
        />
      </label>

      <label className="grid gap-2 text-sm text-paper">
        Photos (optional)
        <input
          ref={photoInput}
          type="file"
          accept={PHOTO_ACCEPT}
          multiple
          disabled={isSubmitting}
          onChange={selectPhotos}
          className="text-sm text-paper-mute file:mr-3 file:border-0 file:bg-ink-raised file:px-3 file:py-2 file:text-paper"
        />
        <span className="text-xs text-paper-mute">
          Up to 3 JPG, PNG, or WebP photos, 5 MB each.
        </span>
        {photos.length > 0 && (
          <span className="text-xs text-paper-mute">
            Selected: {photos.map((file) => file.name).join(", ")}
          </span>
        )}
      </label>

      <label className="grid gap-2 text-sm text-paper">
        Video (optional)
        <input
          ref={videoInput}
          type="file"
          accept={VIDEO_ACCEPT}
          disabled={isSubmitting}
          onChange={selectVideo}
          className="text-sm text-paper-mute file:mr-3 file:border-0 file:bg-ink-raised file:px-3 file:py-2 file:text-paper"
        />
        <span className="text-xs text-paper-mute">
          One MP4, WebM, or MOV video, up to 25 MB.
        </span>
        {video && <span className="text-xs text-paper-mute">Selected: {video.name}</span>}
      </label>

      {mediaError && <p className="text-sm text-ember" role="alert">{mediaError}</p>}

      <label aria-hidden="true" className="hidden">
        Website
        <input
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </label>

      <p className="text-xs text-paper-mute">
        By submitting, you agree that your review and name may be shown publicly after approval.
      </p>

      <button type="submit" className="ember-btn justify-self-start" disabled={isSubmitting}>
        {isSubmitting ? "Submitting…" : "Submit review"}
      </button>
      {message && (
        <p
          className={`text-sm ${submitError ? "text-ember" : "text-paper"}`}
          role={submitError ? "alert" : "status"}
        >
          {message}
        </p>
      )}
    </form>
  );
}
