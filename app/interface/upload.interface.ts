/** One image in the S3 bucket. */
export interface UploadedImage {
  key: string;
  url: string;
  size: number;
  lastModified: string;
}

/** `GET /upload`: a page can hold fewer than `limit` items while `hasMore` is true. */
export interface UploadedImagesPage {
  items: UploadedImage[];
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

/** `POST /upload`: the S3 key of each uploaded image, in the order sent. */
export interface UploadImagesResult {
  keys: string[];
}

// Same limits as the backend's upload middleware.
export const MAX_IMAGES_PER_UPLOAD = 10;
export const MAX_IMAGE_SIZE_MB = 5;
export const IMAGE_MIME_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
export const DEFAULT_UPLOAD_FOLDER = "uploads";
