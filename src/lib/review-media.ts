export const REVIEW_PHOTO_LIMIT = 5 * 1024 * 1024;
export const REVIEW_VIDEO_LIMIT = 25 * 1024 * 1024;
export const REVIEW_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const REVIEW_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"] as const;

export type ReviewMediaKind = "image" | "video";
