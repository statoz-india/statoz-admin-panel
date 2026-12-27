"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Copy,
  Folder,
  ImageIcon,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  DEFAULT_UPLOAD_FOLDER,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_MB,
  MAX_IMAGES_PER_UPLOAD,
  type UploadedImage,
  type UploadedImagesPage,
  type UploadImagesResult,
} from "@/app/interface/upload.interface";
import { apiRequest } from "@/app/utils/apiRequest";

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong";

/** The most the backend returns per request. */
const LIST_LIMIT = 1000;
/** Images drawn at a time in one folder. */
const IMAGES_SHOWN_STEP = 60;

function listImages(cursor: string | null) {
  const query = new URLSearchParams({ limit: String(LIST_LIMIT) });
  if (cursor) query.set("cursor", cursor);
  return apiRequest<UploadedImagesPage>(
    `/api/upload?${query}`,
    { method: "GET" },
    "Failed to load images",
  );
}

/** Subfolders (with image counts, nested ones included) and images directly in `path`. */
function folderContents(images: UploadedImage[], path: string) {
  const prefix = path ? `${path}/` : "";
  const folders = new Map<string, number>();
  const direct: UploadedImage[] = [];
  for (const image of images) {
    if (!image.key.startsWith(prefix)) continue;
    const rest = image.key.slice(prefix.length);
    const slash = rest.indexOf("/");
    if (slash === -1) {
      direct.push(image);
    } else {
      const name = rest.slice(0, slash);
      folders.set(name, (folders.get(name) ?? 0) + 1);
    }
  }
  return { folders: [...folders], images: direct };
}

// Not apiRequest: it sends a JSON content type, and the browser has to set
// the multipart boundary itself.
async function uploadImages(
  files: File[],
  folder: string,
): Promise<UploadImagesResult> {
  const form = new FormData();
  for (const file of files) form.append("images", file);
  form.append("folder", folder);

  const res = await fetch("/api/upload", {
    method: "POST",
    credentials: "include",
    body: form,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new Error(body?.message || "Failed to upload images");
  }
  return body.data as UploadImagesResult;
}

function validateFiles(files: File[]): string {
  if (files.length > MAX_IMAGES_PER_UPLOAD) {
    return `Choose up to ${MAX_IMAGES_PER_UPLOAD} images at a time.`;
  }
  const wrongType = files.find((f) => !IMAGE_MIME_TYPES.includes(f.type));
  if (wrongType) {
    return `"${wrongType.name}" is not a JPEG, PNG, WebP or GIF image.`;
  }
  const tooBig = files.find((f) => f.size > MAX_IMAGE_SIZE_MB * 1024 * 1024);
  if (tooBig) return `"${tooBig.name}" is larger than ${MAX_IMAGE_SIZE_MB} MB.`;
  return "";
}

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function ImagesSection() {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  /** Open folder, e.g. "tennis-player/cards"; "" is the top of the bucket. */
  const [path, setPath] = useState("");
  const [shown, setShown] = useState(IMAGES_SHOWN_STEP);

  const fileInput = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [folder, setFolder] = useState(DEFAULT_UPLOAD_FOLDER);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadedKeys, setUploadedKeys] = useState<string[]>([]);

  // The backend has no folder listing, so every key is loaded and the folders
  // are worked out from them.
  useEffect(() => {
    let cancelled = false;
    const loadAll = async () => {
      let cursor: string | null = null;
      try {
        do {
          const page: UploadedImagesPage = await listImages(cursor);
          if (cancelled) return;
          setImages((prev) => [...prev, ...page.items]);
          cursor = page.nextCursor;
        } while (cursor);
      } catch (err) {
        if (!cancelled) setListError(messageOf(err));
      }
      if (!cancelled) setLoading(false);
    };
    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const contents = useMemo(() => folderContents(images, path), [images, path]);
  const crumbs = path ? path.split("/") : [];

  const openFolder = (next: string) => {
    setPath(next);
    setShown(IMAGES_SHOWN_STEP);
  };

  const refresh = () => {
    setImages([]);
    setListError("");
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const chooseFiles = (chosen: File[]) => {
    setFiles(chosen);
    setUploadError(validateFiles(chosen));
    setUploadedKeys([]);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading || files.length === 0) return;
    const invalid = validateFiles(files);
    if (invalid) {
      setUploadError(invalid);
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadedKeys([]);
    try {
      const { keys } = await uploadImages(
        files,
        folder.trim() || DEFAULT_UPLOAD_FOLDER,
      );
      setUploadedKeys(keys);
      setFiles([]);
      // Otherwise picking the same file again wouldn't fire a change event.
      if (fileInput.current) fileInput.current.value = "";
      refresh();
    } catch (err) {
      setUploadError(messageOf(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-white">
            <ImageIcon className="h-6 w-6 text-cyan-400" />
            S3 Images
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Upload images and browse the ones already stored, folder by folder.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm text-gray-300 hover:bg-zinc-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <form
        onSubmit={handleUpload}
        className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
      >
        <div className="flex flex-wrap items-end gap-4">
          <label className="min-w-0 flex-1 text-sm text-gray-300">
            Images
            <input
              ref={fileInput}
              type="file"
              multiple
              accept={IMAGE_MIME_TYPES.join(",")}
              disabled={uploading}
              onChange={(e) => chooseFiles(Array.from(e.target.files ?? []))}
              className="mt-1 block w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-gray-300 file:mr-3 file:rounded file:border-0 file:bg-zinc-700 file:px-3 file:py-1 file:text-white"
            />
          </label>
          <label className="text-sm text-gray-300">
            Folder
            <input
              type="text"
              value={folder}
              disabled={uploading}
              onChange={(e) => setFolder(e.target.value)}
              placeholder={DEFAULT_UPLOAD_FOLDER}
              className="mt-1 block w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <button
            type="submit"
            disabled={uploading || files.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {uploading ? "Uploading…" : "Upload"}
          </button>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          JPEG, PNG, WebP or GIF. Up to {MAX_IMAGES_PER_UPLOAD} images,{" "}
          {MAX_IMAGE_SIZE_MB} MB each.
        </p>

        {uploadError && (
          <p role="alert" className="mt-3 text-sm text-red-300">
            {uploadError}
          </p>
        )}
        {uploadedKeys.length > 0 && (
          <div role="status" className="mt-3 text-sm text-emerald-300">
            Uploaded {uploadedKeys.length}{" "}
            {uploadedKeys.length === 1 ? "image" : "images"}:
            <ul className="mt-2 space-y-1">
              {uploadedKeys.map((key) => (
                <li key={key} className="flex items-center gap-2">
                  <span className="font-mono text-xs break-all text-gray-300">
                    {key}
                  </span>
                  <CopyButton value={key} label="Copy key" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>

      {listError && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-700 bg-red-950/40 px-4 py-3 text-sm text-red-300"
        >
          {listError}
          {images.length > 0 && " Some folders or images may be missing."}
        </div>
      )}

      <nav
        aria-label="Folder path"
        className="mb-4 flex flex-wrap items-center gap-1 text-sm"
      >
        {["All folders", ...crumbs].map((name, i) => {
          const target = crumbs.slice(0, i).join("/");
          const current = i === crumbs.length;
          return (
            <span key={target} className="inline-flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-4 w-4 text-gray-600" />}
              <button
                type="button"
                onClick={() => openFolder(target)}
                aria-current={current ? "page" : undefined}
                className={
                  current
                    ? "font-medium text-white"
                    : "text-cyan-400 hover:text-cyan-300"
                }
              >
                {name}
              </button>
            </span>
          );
        })}
      </nav>

      {contents.folders.length > 0 && (
        <ul className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {contents.folders.map(([name, count]) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => openFolder(path ? `${path}/${name}` : name)}
                className="flex w-full items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-left hover:bg-zinc-800"
              >
                <Folder className="h-6 w-6 shrink-0 text-cyan-400" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium break-all text-white">
                    {name}
                  </span>
                  <span className="text-xs text-gray-500">
                    {count.toLocaleString("en-IN")}{" "}
                    {count === 1 ? "image" : "images"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {contents.images.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {contents.images.slice(0, shown).map((image) => (
            <ImageCard key={image.key} image={image} />
          ))}
        </ul>
      )}

      {contents.images.length > shown && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setShown((n) => n + IMAGES_SHOWN_STEP)}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-gray-300 hover:bg-zinc-800"
          >
            Show more ({contents.images.length - shown} left)
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          Loading images…
        </div>
      ) : (
        !listError &&
        contents.folders.length === 0 &&
        contents.images.length === 0 && (
          <div className="rounded-xl border border-zinc-800 py-16 text-center text-sm text-gray-500">
            {path ? "This folder is empty." : "No images yet."}
          </div>
        )
      )}
    </div>
  );
}

function ImageCard({ image }: { image: UploadedImage }) {
  return (
    <li className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/50">
      <a href={image.url} target="_blank" rel="noopener noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.url}
          alt={image.key}
          loading="lazy"
          className="h-36 w-full bg-zinc-800 object-contain"
        />
      </a>
      <div className="p-3">
        <p className="font-mono text-xs break-all text-gray-300">{image.key}</p>
        <p className="mt-1 text-xs text-gray-500">
          {formatSize(image.size)} ·{" "}
          {new Date(image.lastModified).toLocaleDateString("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
          })}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <CopyButton value={image.key} label="Copy key" />
          <CopyButton value={image.url} label="Copy URL" />
        </div>
      </div>
    </li>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex shrink-0 items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : label}
    </button>
  );
}
