// Verifies Firebase ID tokens without any Node or Firebase SDK.
// Google publishes the signing keys as a JWK set; we verify RS256 signatures
// with WebCrypto. Keys are cached for one hour.

const JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const CACHE_MS = 60 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 300;

let keyCache = { keys: null, fetchedAt: 0 };

export class AuthError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.status = status;
  }
}

function base64UrlToBytes(input) {
  const pad = input.length % 4 ? "=".repeat(4 - (input.length % 4)) : "";
  const binary = atob(input.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

function base64UrlToJson(input) {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(input)));
}

async function getSigningKeys() {
  const now = Date.now();
  if (keyCache.keys && now - keyCache.fetchedAt < CACHE_MS) {
    return keyCache.keys;
  }
  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new AuthError("Unable to load signing keys", 503);
  const body = await res.json();
  keyCache = { keys: body.keys || [], fetchedAt: now };
  return keyCache.keys;
}

export async function verifyFirebaseIdToken(token, projectId) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new AuthError("Malformed token");
  const [headerB64, payloadB64, signatureB64] = parts;

  const header = base64UrlToJson(headerB64);
  const payload = base64UrlToJson(payloadB64);

  if (header.alg !== "RS256") throw new AuthError("Unsupported token algorithm");

  const jwk = (await getSigningKeys()).find((k) => k.kid === header.kid);
  if (!jwk) throw new AuthError("Unknown signing key");

  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signed = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    base64UrlToBytes(signatureB64),
    signed
  );
  if (!valid) throw new AuthError("Invalid token signature");

  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) throw new AuthError("Token audience mismatch");
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new AuthError("Token issuer mismatch");
  }
  if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new AuthError("Invalid subject");
  }
  if (typeof payload.exp !== "number" || payload.exp <= now) {
    throw new AuthError("Token expired");
  }
  if (typeof payload.iat !== "number" || payload.iat > now + CLOCK_SKEW_SECONDS) {
    throw new AuthError("Token issued in the future");
  }
  return payload;
}

export async function requireAdmin(request, env) {
  const header = request.headers.get("Authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new AuthError("Missing bearer token", 401);

  const claims = await verifyFirebaseIdToken(match[1], env.FIREBASE_PROJECT_ID);
  if (claims.admin !== true) throw new AuthError("Admin access required", 403);
  return claims;
}
