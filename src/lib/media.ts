export interface EmbeddedVideo {
  embedUrl: string;
  provider: "youtube" | "gdrive";
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{6,20}$/;
const GDRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;

/**
 * Safely converts YouTube or Google Drive links into embeddable iframe URLs.
 */
export function toEmbedVideoUrl(rawUrl: string): EmbeddedVideo | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();

  if (
    host === "youtube.com" ||
    host === "www.youtube.com" ||
    host === "m.youtube.com" ||
    host === "www.youtube-nocookie.com"
  ) {
    let videoId = parsed.searchParams.get("v");

    if (!videoId && parsed.pathname.startsWith("/embed/")) {
      videoId = parsed.pathname.split("/")[2] ?? null;
    } else if (!videoId && parsed.pathname.startsWith("/shorts/")) {
      videoId = parsed.pathname.split("/")[2] ?? null;
    }

    if (videoId && YOUTUBE_ID_RE.test(videoId)) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        provider: "youtube",
      };
    }
    return null;
  }

  if (host === "youtu.be") {
    const videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0];
    if (videoId && YOUTUBE_ID_RE.test(videoId)) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        provider: "youtube",
      };
    }
    return null;
  }

  if (host === "drive.google.com") {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    const fileId = fileMatch?.[1] ?? parsed.searchParams.get("id");
    if (fileId && GDRIVE_ID_RE.test(fileId)) {
      return {
        embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        provider: "gdrive",
      };
    }
    return null;
  }

  return null;
}

export function isSafeHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function parseTechStack(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
