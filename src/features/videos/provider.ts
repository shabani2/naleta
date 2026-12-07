/**
 * Normalisation des URL vidéo (M3) : YouTube et Vimeo uniquement.
 * Aucun fetch serveur (pas de SSRF) : seul l'identifiant est extrait et
 * l'intégration se fait côté client en click-to-load.
 */

export type VideoProvider = "YOUTUBE" | "VIMEO";

export interface NormalizedVideo {
  provider: VideoProvider;
  providerVideoId: string;
  /** URL canonique de la page de la vidéo (lien de repli accessible). */
  sourceUrl: string;
  /** URL d'intégration (iframe click-to-load uniquement). */
  embedUrl: string;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^[0-9]{1,19}$/;

function youtubeIdFromUrl(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);
  if (host === "youtu.be") {
    if (segments.length !== 1) return null;
    const id = segments[0];
    return id && YOUTUBE_ID.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com") {
    const path = url.pathname;
    if (path === "/watch") {
      const id = url.searchParams.get("v");
      return id && YOUTUBE_ID.test(id) ? id : null;
    }
    for (const prefix of ["/embed/", "/shorts/", "/live/"]) {
      if (path.startsWith(prefix)) {
        const rest = path.slice(prefix.length).split("/").filter(Boolean);
        if (rest.length !== 1) return null;
        const id = rest[0];
        return id && YOUTUBE_ID.test(id) ? id : null;
      }
    }
    return null;
  }
  if (host === "www.youtube-nocookie.com" || host === "youtube-nocookie.com") {
    const match = url.pathname.match(/^\/embed\/([^/]+)$/);
    const id = match?.[1];
    return id && YOUTUBE_ID.test(id) ? id : null;
  }
  return null;
}

function vimeoIdFromUrl(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (host !== "vimeo.com" && host !== "www.vimeo.com" && host !== "player.vimeo.com") {
    return null;
  }
  const segments = url.pathname.split("/").filter(Boolean);
  if (host === "player.vimeo.com") {
    if (segments.length !== 2 || segments[0] !== "video") return null;
    const id = segments[1];
    return id && VIMEO_ID.test(id) ? id : null;
  }
  if (segments.length !== 1) return null;
  const id = segments[0];
  return id && VIMEO_ID.test(id) ? id : null;
}

/** Normalise une URL YouTube/Vimeo, rejette tout le reste (dont javascript:). */
export function normalizeVideoUrl(input: unknown): NormalizedVideo | null {
  if (typeof input !== "string" || input.length === 0 || input.length > 2048) return null;
  const trimmed = input.trim();
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password || url.port) return null;
  const youtubeId = youtubeIdFromUrl(url);
  if (youtubeId) {
    return {
      provider: "YOUTUBE",
      providerVideoId: youtubeId,
      sourceUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}`,
    };
  }
  const vimeoId = vimeoIdFromUrl(url);
  if (vimeoId) {
    return {
      provider: "VIMEO",
      providerVideoId: vimeoId,
      sourceUrl: `https://vimeo.com/${vimeoId}`,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
    };
  }
  return null;
}
