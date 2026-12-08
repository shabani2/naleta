/**
 * Structured social links share the existing SiteSettings.socialLinks JSON field.
 * Records without a platform are legacy and can be recognised by their domain.
 */
export const SOCIAL_NETWORKS = [
  { key: "facebook", label: "Facebook", domains: ["facebook.com", "fb.com"], placeholder: "https://www.facebook.com/nom-de-la-page" },
  { key: "instagram", label: "Instagram", domains: ["instagram.com"], placeholder: "https://www.instagram.com/nom-du-compte/" },
  { key: "youtube", label: "YouTube", domains: ["youtube.com", "youtu.be"], placeholder: "https://www.youtube.com/@nom-de-la-chaine" },
  { key: "tiktok", label: "TikTok", domains: ["tiktok.com"], placeholder: "https://www.tiktok.com/@nom-du-compte" },
  { key: "linkedin", label: "LinkedIn", domains: ["linkedin.com"], placeholder: "https://www.linkedin.com/company/nom-de-la-page/" },
  { key: "x", label: "X (Twitter)", domains: ["x.com", "twitter.com"], placeholder: "https://x.com/nom-du-compte" },
] as const;

export type SocialNetworkKey = (typeof SOCIAL_NETWORKS)[number]["key"];
export type SiteSocialLink = { label: string; url: string; platform?: SocialNetworkKey | "other" };
export const SOCIAL_URL_LIMIT = 500;
export const OTHER_SOCIAL_LINKS_LIMIT = 5;

export function isSafeSocialUrl(value: string): boolean {
  if (value.length > SOCIAL_URL_LIMIT || !/^https:\/\//i.test(value) || /[\\\s]/u.test(value) || [...value].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

export function isSocialNetworkUrl(value: string, key: SocialNetworkKey): boolean {
  if (!isSafeSocialUrl(value)) return false;
  const host = new URL(value).hostname.toLowerCase();
  return SOCIAL_NETWORKS.some((network) =>
    network.key === key && network.domains.some((domain) => host === domain || host.endsWith(`.${domain}`)),
  );
}

function partitionSocialLinks(links: readonly SiteSocialLink[]) {
  const named = Object.fromEntries(SOCIAL_NETWORKS.map(({ key }) => [key, null])) as Record<SocialNetworkKey, string | null>;
  const other: SiteSocialLink[] = [];
  // Prefer explicit settings over entries saved with the old free-form fields.
  for (const link of links.filter((item) => item.platform && item.platform !== "other")) {
    const key = link.platform as SocialNetworkKey;
    if (named[key] === null && isSocialNetworkUrl(link.url, key)) named[key] = link.url;
  }
  for (const link of links) {
    if (link.platform && link.platform !== "other") continue;
    if (!isSafeSocialUrl(link.url)) continue;
    const matched = link.platform === undefined ? SOCIAL_NETWORKS.find(({ key }) => isSocialNetworkUrl(link.url, key)) : undefined;
    if (matched && named[matched.key] === null) named[matched.key] = link.url;
    else other.push(link);
  }
  return { named, other };
}

export function getSocialNetworkLinks(links: readonly SiteSocialLink[]) {
  return partitionSocialLinks(links).named;
}

export function getOtherSocialLinks(links: readonly SiteSocialLink[]) {
  return partitionSocialLinks(links).other;
}
