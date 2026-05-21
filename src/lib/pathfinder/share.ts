import type { GeneratedSession } from "./types";

function toBase64Url(input: string) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(input, "utf8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
  }

  const encoded = btoa(unescape(encodeURIComponent(input)));
  return encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");

  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("utf8");
  }

  return decodeURIComponent(escape(atob(padded)));
}

export function encodeSessionSnapshot(session: GeneratedSession) {
  return toBase64Url(
    JSON.stringify({
      v: 1,
      session
    })
  );
}

export function decodeSessionSnapshot(snapshot: string) {
  try {
    const parsed = JSON.parse(fromBase64Url(snapshot)) as { v: number; session: GeneratedSession };
    return parsed.session;
  } catch {
    return null;
  }
}
