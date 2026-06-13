/**
 * Statute oracle source layer. Fetches CA Civil Code §1950.5 live from the
 * California Legislature (leginfo), which is server-rendered and string-
 * matchable. We never rely on training memory for the law: every quote we cite
 * must be a verbatim substring of text fetched this session (see gate:statute).
 */

export const CA_CIV_1950_5_URL =
  "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=1950.5.";

/** Normalize so HTML layout and smart punctuation can't break a verbatim match:
 * fold non-breaking spaces, curly quotes, and en/em dashes to ASCII, then
 * collapse whitespace runs. Apply identically to fetched text AND our quotes. */
export function normalizeStatuteText(s: string): string {
  return s
    .replace(/ /g, " ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&rsquo;|&lsquo;|&apos;/gi, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/gi, '"')
    .replace(/&sect;|&#167;/gi, "§")
    .replace(/&ndash;|&mdash;|&#8211;|&#8212;/gi, "-")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

/** Strip scripts/styles/tags and decode common entities to recover readable text. */
export function stripHtml(html: string): string {
  const noScript = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");
  const noTags = noScript.replace(/<[^>]+>/g, " ");
  return decodeEntities(noTags);
}

export type FetchedStatute = {
  url: string;
  status: number;
  fetchedAt: string;
  raw: string;
  text: string;
  normalized: string;
};

export async function fetchStatute(now: string): Promise<FetchedStatute> {
  const res = await fetch(CA_CIV_1950_5_URL, {
    headers: { "User-Agent": "deposit-hawk/0.1 (statute oracle)" },
  });
  const raw = await res.text();
  if (!res.ok) throw new Error(`leginfo returned ${res.status}`);
  const text = stripHtml(raw);
  return {
    url: CA_CIV_1950_5_URL,
    status: res.status,
    fetchedAt: now,
    raw,
    text,
    normalized: normalizeStatuteText(text),
  };
}
