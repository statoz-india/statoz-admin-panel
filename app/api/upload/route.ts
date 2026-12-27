// GET  /api/upload -> backend GET  /upload (super admins only, cursor-paginated)
// POST /api/upload -> backend POST /upload (super admins only, multipart)

import { NextRequest, NextResponse } from "next/server";
import type {
  UploadedImagesPage,
  UploadImagesResult,
} from "@/app/interface/upload.interface";
import {
  authenticatedFetch,
  errorResponse,
  extractBackendErrorMessage,
  handleExternalApiResponse,
  successResponse,
} from "../utils/api-helper";

async function proxyUpload<T>(
  endpoint: string,
  init: RequestInit,
  fallbackMessage: string,
): Promise<NextResponse> {
  const response = await authenticatedFetch(endpoint, init);

  if (response.status === 401 || response.status === 498) {
    return await errorResponse("Session expired. Please log in again.");
  }

  if (!response.ok) {
    // nginx answers some errors with an HTML page, which isn't worth showing.
    const errorData = await response.json().catch(() => ({}));
    const fallback =
      response.status === 413
        ? "These images are too large to send together. Upload fewer at a time."
        : `${fallbackMessage} (Status: ${response.status})`;
    return NextResponse.json(
      {
        success: false,
        message: extractBackendErrorMessage(errorData ?? {}, fallback),
      },
      { status: response.status },
    );
  }

  const body = await handleExternalApiResponse<{ data: T; message?: string }>(
    response,
  );
  return successResponse(body.data, {
    status: response.status,
    message: body.message,
  });
}

function serverError(error: unknown, message: string) {
  if (error instanceof NextResponse) return error;
  console.error(`${message}:`, error);
  return NextResponse.json({ success: false, message }, { status: 500 });
}

export async function GET(request: NextRequest) {
  const fallback = "Failed to fetch images";
  try {
    const incoming = new URL(request.url).searchParams;
    const outgoing = new URLSearchParams();
    for (const key of ["limit", "cursor"]) {
      const value = incoming.get(key);
      if (value) outgoing.set(key, value);
    }
    const query = outgoing.toString();
    return await proxyUpload<UploadedImagesPage>(
      `/upload${query ? `?${query}` : ""}`,
      { method: "GET" },
      fallback,
    );
  } catch (error) {
    return serverError(error, fallback);
  }
}

export async function POST(request: NextRequest) {
  const fallback = "Failed to upload images";
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
      return NextResponse.json(
        { success: false, message: "Send the images as multipart/form-data" },
        { status: 400 },
      );
    }

    return await proxyUpload<UploadImagesResult>(
      "/upload",
      {
        method: "POST",
        // Buffered, not streamed, so it can be resent after a token refresh.
        body: await request.arrayBuffer(),
        // Overrides the helper's JSON type; carries the multipart boundary.
        headers: { "Content-Type": contentType },
      },
      fallback,
    );
  } catch (error) {
    return serverError(error, fallback);
  }
}
