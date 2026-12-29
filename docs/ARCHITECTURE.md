# Architecture

## Components

- **Static frontend** (`public/`): HTML pages and ES modules. No build step.
- **Firebase Authentication**: issues ID tokens. Admin rights come from the
  `admin` custom claim, checked both in the browser (for UI) and in the Worker
  and database rules (for enforcement).
- **Firebase Realtime Database**: stores lecture metadata.
  - `lectures/`: published lectures. Public read, admin write.
  - `drafts/`: lectures awaiting publication. Admin read and write only.
- **Cloudflare Worker** (`cloudflare/worker/`): the only component that talks
  to R2. It verifies Firebase ID tokens and issues multipart operations.
- **Cloudflare R2**: stores the media objects. Objects are written only through the Worker.

## Data model (planned, foundation level)

```
lectures/{id}
  title: string (1 to 200 characters)
  key: string (R2 object key)
  size: number (bytes)
  contentType: string
  uploadedAt: number (server timestamp)
  date: number (optional, used for ordering)

drafts/{id}
  same fields as lectures, awaiting review
```

## Multipart upload flow

```
Browser                          Worker                          R2
  | POST /api/uploads/init  ---->  verify token, validate,       |
  |                                createMultipartUpload  ------> |
  | <-- { key, uploadId, partSize }                              |
  | PUT /api/uploads/part (xN, 3 at a time, retry with backoff) |
  |  ---------------------------->  uploadPart  ---------------> |
  | <-- { partNumber, etag }                                     |
  | POST /api/uploads/complete  -->  complete(parts)  ---------> |
  | <-- { key, size }                                            |
  | write drafts/{id} via Realtime Database (admin rules)        |
```

On failure or cancellation, the browser calls `POST /api/uploads/abort` so R2
does not keep orphaned parts.

## Part size and limits

- R2 requires every part except the last to be at least 5 MiB. The default
  part size is 16 MiB.
- A 2 GiB file needs about 128 parts. The Worker caps the part count and the
  total size.
- Each part passes through a Worker request, so the per-part size is kept well
  below Worker memory and request-size limits. Confirm the current limits in
  Cloudflare's documentation before changing `uploadPartSizeBytes`.

## Planned next steps

- Persist upload sessions in the database so interrupted uploads can resume after
  a browser restart.
- Add a scheduled Worker job that aborts stale sessions.
- Add signed playback URLs or a streaming endpoint for published media.
