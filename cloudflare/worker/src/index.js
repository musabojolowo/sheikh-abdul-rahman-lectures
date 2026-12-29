// Multipart upload gateway for lecture media stored in Cloudflare R2.
// Every upload route requires a Firebase ID token with the admin claim.

import { AuthError, requireAdmin } from "./auth.js";
import { corsHeaders, json, withHeaders } from "./responses.js";
import {
  ALLOWED_CONTENT_TYPES,
  LIMITS,
  isSafeObjectKey,
  parsePartNumber,
  sanitizeFileName,
} from "./validation.js";

const DEFAULT_MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024;

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    try {
      const response = await route(request, env);
      return withHeaders(response, corsHeaders(request, env));
    } catch (err) {
      if (err instanceof AuthError) {
        return withHeaders(json({ error: err.message }, err.status), corsHeaders(request, env));
      }
      console.error("Unhandled error:", err);
      return withHeaders(json({ error: "Internal error" }, 500), corsHeaders(request, env));
    }
  },
};

async function route(request, env) {
  const url = new URL(request.url);

  if (request.method === "GET" && url.pathname === "/api/health") {
    return json({ ok: true });
  }

  if (!url.pathname.startsWith("/api/uploads/")) {
    return json({ error: "Not found" }, 404);
  }

  await requireAdmin(request, env);

  const action = url.pathname.slice("/api/uploads/".length);
  const routeKey = `${request.method} ${action}`;

  switch (routeKey) {
    case "POST init":
      return initUpload(request, env);
    case "PUT part":
      return uploadPart(request, env, url);
    case "POST complete":
      return completeUpload(request, env);
    case "POST abort":
      return abortUpload(request, env);
    default:
      return json({ error: "Not found" }, 404);
  }
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function initUpload(request, env) {
  const body = await readJson(request);
  if (!body) return json({ error: "Invalid JSON body" }, 400);

  const fileName = sanitizeFileName(body.fileName);
  const contentType = body.contentType;
  const size = body.size;
  const partSize = body.partSize;
  const maxUploadBytes = Number(env.MAX_UPLOAD_BYTES) || DEFAULT_MAX_UPLOAD_BYTES;

  if (!fileName) return json({ error: "Invalid file name" }, 400);
  if (!Object.prototype.hasOwnProperty.call(ALLOWED_CONTENT_TYPES, contentType)) {
    return json({ error: "Unsupported content type" }, 415);
  }
  if (!Number.isInteger(size) || size <= 0 || size > maxUploadBytes) {
    return json({ error: "File size is not allowed" }, 413);
  }
  if (
    !Number.isInteger(partSize) ||
    partSize < LIMITS.MIN_PART_BYTES ||
    partSize > LIMITS.MAX_PART_BYTES
  ) {
    return json({ error: "Part size is not allowed" }, 400);
  }
  if (Math.ceil(size / partSize) > LIMITS.MAX_PARTS) {
    return json({ error: "Too many parts for this file" }, 400);
  }

  const key = `lectures/${crypto.randomUUID()}/${fileName}`;
  const upload = await env.MEDIA_BUCKET.createMultipartUpload(key, {
    httpMetadata: { contentType },
  });

  return json({ key, uploadId: upload.uploadId, partSize }, 201);
}

async function uploadPart(request, env, url) {
  const key = url.searchParams.get("key");
  const uploadId = url.searchParams.get("uploadId");
  const partNumber = parsePartNumber(url.searchParams.get("partNumber"));

  if (!isSafeObjectKey(key)) return json({ error: "Invalid key" }, 400);
  if (!uploadId || uploadId.length > 1024) return json({ error: "Invalid upload id" }, 400);
  if (partNumber === null) return json({ error: "Invalid part number" }, 400);

  const declared = Number(request.headers.get("Content-Length"));
  if (!Number.isInteger(declared) || declared <= 0 || declared > LIMITS.MAX_PART_BYTES) {
    return json({ error: "Part size is not allowed" }, 413);
  }

  const data = await request.arrayBuffer();
  if (data.byteLength !== declared) {
    return json({ error: "Part length mismatch" }, 400);
  }

  const upload = env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId);
  const part = await upload.uploadPart(partNumber, data);

  return json({ partNumber: part.partNumber, etag: part.etag });
}

async function completeUpload(request, env) {
  const body = await readJson(request);
  if (!body) return json({ error: "Invalid JSON body" }, 400);

  const { key, uploadId, parts } = body;
  if (!isSafeObjectKey(key)) return json({ error: "Invalid key" }, 400);
  if (!uploadId || typeof uploadId !== "string") return json({ error: "Invalid upload id" }, 400);
  if (!Array.isArray(parts) || parts.length === 0 || parts.length > LIMITS.MAX_PARTS) {
    return json({ error: "Invalid parts list" }, 400);
  }

  const cleanParts = [];
  for (const part of parts) {
    const partNumber = parsePartNumber(part && part.partNumber);
    if (partNumber === null || typeof part.etag !== "string" || part.etag.length > 256) {
      return json({ error: "Invalid part entry" }, 400);
    }
    cleanParts.push({ partNumber, etag: part.etag });
  }

  const upload = env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId);
  const object = await upload.complete(cleanParts);

  return json({ key, size: object.size });
}

async function abortUpload(request, env) {
  const body = await readJson(request);
  if (!body) return json({ error: "Invalid JSON body" }, 400);

  const { key, uploadId } = body;
  if (!isSafeObjectKey(key)) return json({ error: "Invalid key" }, 400);
  if (!uploadId || typeof uploadId !== "string") return json({ error: "Invalid upload id" }, 400);

  const upload = env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId);
  await upload.abort();

  return json({ aborted: true });
}
