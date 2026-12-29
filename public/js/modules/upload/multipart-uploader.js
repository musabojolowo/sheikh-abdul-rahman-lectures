// Browser-side multipart uploader for large files.
// Works on phones and desktops: it slices the File with Blob.slice(), so only
// one part is held in memory per worker at a time. The Worker generates the
// object key and performs every R2 operation.

import { APP_CONFIG, UPLOAD_API_BASE, isConfigured } from "../../config.js";

const ALLOWED_TYPES = ["audio/mpeg", "audio/mp4", "video/mp4", "application/pdf"];
const NON_RETRYABLE_STATUSES = [400, 401, 403, 413, 415];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function validateUploadFile(file) {
  if (!file) throw new Error("Choose a file to upload.");
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("This file type is not supported.");
  }
  if (file.size <= 0) throw new Error("The file is empty.");
  if (file.size > APP_CONFIG.maxUploadBytes) {
    throw new Error("The file is larger than the allowed limit.");
  }
  const partCount = Math.ceil(file.size / APP_CONFIG.uploadPartSizeBytes);
  if (partCount > APP_CONFIG.maxParts) {
    throw new Error("The file needs too many parts to upload.");
  }
}

export class MultipartUploader {
  /**
   * @param {object} options
   * @param {File} options.file
   * @param {() => Promise<string>} options.getToken  Returns a fresh Firebase ID token.
   * @param {(percent: number) => void} [options.onProgress]
   */
  constructor({ file, getToken, onProgress = () => {} }) {
    this.file = file;
    this.getToken = getToken;
    this.onProgress = onProgress;
    this.partSize = APP_CONFIG.uploadPartSizeBytes;
    this.controller = new AbortController();
    this.session = null;
    this.completedBytes = 0;
  }

  cancel() {
    this.controller.abort();
  }

  async start() {
    if (!isConfigured(UPLOAD_API_BASE)) {
      throw new Error("The upload service is not configured yet.");
    }
    validateUploadFile(this.file);

    const partCount = Math.ceil(this.file.size / this.partSize);

    this.session = await this.post("/api/uploads/init", {
      fileName: this.file.name,
      contentType: this.file.type,
      size: this.file.size,
      partSize: this.partSize,
    });

    try {
      const parts = await this.uploadAllParts(partCount);
      const result = await this.post("/api/uploads/complete", {
        key: this.session.key,
        uploadId: this.session.uploadId,
        parts,
      });
      this.onProgress(100);
      return result;
    } catch (error) {
      await this.abort().catch(() => {});
      throw error;
    }
  }

  async uploadAllParts(partCount) {
    const parts = new Array(partCount);
    let nextPart = 1;
    const concurrency = Math.min(APP_CONFIG.uploadConcurrency, partCount);

    const worker = async () => {
      while (nextPart <= partCount) {
        const partNumber = nextPart++;
        parts[partNumber - 1] = await this.uploadPartWithRetry(partNumber);
      }
    };

    await Promise.all(Array.from({ length: concurrency }, worker));
    return parts;
  }

  async uploadPartWithRetry(partNumber) {
    const partLength = this.partLength(partNumber);
    for (let attempt = 1; ; attempt++) {
      try {
        const part = await this.uploadPart(partNumber);
        this.completedBytes += partLength;
        this.onProgress(Math.min(99, Math.floor((this.completedBytes / this.file.size) * 100)));
        return part;
      } catch (error) {
        const stop =
          this.controller.signal.aborted ||
          NON_RETRYABLE_STATUSES.includes(error.status) ||
          attempt >= APP_CONFIG.uploadMaxRetries;
        if (stop) throw error;
        await sleep(500 * 2 ** attempt);
      }
    }
  }

  partLength(partNumber) {
    const start = (partNumber - 1) * this.partSize;
    return Math.min(this.partSize, this.file.size - start);
  }

  async uploadPart(partNumber) {
    const start = (partNumber - 1) * this.partSize;
    const blob = this.file.slice(start, start + this.partLength(partNumber));

    const params = new URLSearchParams({
      key: this.session.key,
      uploadId: this.session.uploadId,
      partNumber: String(partNumber),
    });

    const response = await fetch(`${UPLOAD_API_BASE}/api/uploads/part?${params}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${await this.getToken()}` },
      body: blob,
      signal: this.controller.signal,
    });

    if (!response.ok) {
      throw new HttpError(response.status, `Part ${partNumber} failed (${response.status}).`);
    }
    const data = await response.json();
    return { partNumber, etag: data.etag };
  }

  async abort() {
    if (!this.session) return;
    await this.post("/api/uploads/abort", {
      key: this.session.key,
      uploadId: this.session.uploadId,
    });
  }

  async post(path, body) {
    const response = await fetch(`${UPLOAD_API_BASE}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await this.getToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: this.controller.signal,
    });
    if (!response.ok) {
      throw new HttpError(response.status, `Request failed (${response.status}).`);
    }
    return response.json();
  }
}
