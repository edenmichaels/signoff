/**
 * Pulls supplier details out of whatever was copied from Google Maps: a place link,
 * the text of the business panel, or the "Share" text (name, address and a short link).
 */
export type PastedSupplier = {
  name: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  /** A maps.app.goo.gl / goo.gl link that has to be opened to find the place name. */
  shortLink: string | null;
};

const URL_RE = /https?:\/\/[^\s<>"']+/gi;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+61\s?\(?0?\)?\s?[2-478](?:[\s-]?\d){8}|\(0[2-478]\)\s?\d{4}[\s-]?\d{4}|0[2-478](?:[\s-]?\d){8}|1[38]00(?:[\s-]?\d){6}|13(?:[\s-]?\d){4})/;
const ADDRESS_RE = /\b(QLD|NSW|VIC|SA|WA|TAS|NT|ACT)\s+\d{4}\b/i;
const BARE_SITE_RE = /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|biz|info|co)(?:\.au|\.nz)?(?:\/\S*)?$/i;

const isGoogle = (u: string) => /(^|\.)(google\.[a-z.]+|goo\.gl|g\.co|gstatic\.com|googleusercontent\.com)$/i.test(hostOf(u));

function hostOf(u: string): string {
  try {
    return new URL(u).hostname;
  } catch {
    return "";
  }
}

/** Business name from a full place link, e.g. https://www.google.com/maps/place/Signwave+Newstead/@-27.45,153.04,17z */
export function nameFromPlaceUrl(url: string): string | null {
  const m = url.match(/\/maps\/place\/([^/@?]+)/);
  if (!m) return null;
  try {
    const name = decodeURIComponent(m[1].replace(/\+/g, " ")).trim();
    return name || null;
  } catch {
    return null;
  }
}

/** Panel lines that aren't details: opening hours, ratings, buttons. */
const NOISE = /^(open|closed|opens|closes|directions|save|nearby|send to phone|share|website|call|menu|reviews?|overview|about|suggest an edit|claim this business|\d(\.\d)?\s*\(?[\d,]*\)?|\d(\.\d)?★?.*reviews?)\b/i;

export function parseGoogleMapsPaste(text: string): PastedSupplier {
  const trimmed = text.slice(0, 5000);
  const urls = [...trimmed.matchAll(URL_RE)].map((m) => m[0].replace(/[).,]+$/, ""));
  const placeUrl = urls.find((u) => /google\.[a-z.]+\/maps\/place\//i.test(u)) ?? null;
  const shortLink = urls.find((u) => /^(maps\.app\.goo\.gl|goo\.gl|g\.co)$/i.test(hostOf(u))) ?? null;
  const website = urls.find((u) => !isGoogle(u)) ?? null;

  const lines = trimmed
    .replace(URL_RE, "\n")
    .split(/\r?\n/)
    .map((l) => l.replace(/^[^\p{L}\p{N}(+]+/u, "").trim())
    .filter(Boolean);

  const phone = trimmed.match(PHONE_RE)?.[0].replace(/\s+/g, " ").trim() ?? null;
  const email = trimmed.match(EMAIL_RE)?.[0] ?? null;
  const address = lines.find((l) => ADDRESS_RE.test(l)) ?? null;
  const bareSite = website ? null : (lines.find((l) => BARE_SITE_RE.test(l) && !EMAIL_RE.test(l)) ?? null);

  const name =
    (placeUrl ? nameFromPlaceUrl(placeUrl) : null) ??
    lines.find(
      (l) =>
        l !== address &&
        l !== bareSite &&
        !PHONE_RE.test(l) &&
        !EMAIL_RE.test(l) &&
        !NOISE.test(l) &&
        /\p{L}/u.test(l) &&
        l.length <= 120,
    ) ??
    null;

  return {
    name,
    phone,
    email,
    website: website ?? (bareSite ? `https://${bareSite.replace(/^https?:\/\//, "")}` : null),
    address,
    shortLink: placeUrl ? null : shortLink,
  };
}
