// Company colours (Settings → Company colours). Pure maths, no React: the app, customer pages and PDFs share it.
// A shop picks a main colour and a highlight colour. Where a colour would make text hard to read,
// a darker or lighter shade of it is used instead, so every screen still passes WCAG AA.

export const BRAND_DEFAULTS = { main: "#c2410c", highlight: "#facc15" } as const;

const WHITE = "#ffffff";
const INK = "#1c1917";
const PAPER = "#faf7f2";
const DARK_PAPER = "#17130f";
const BAR = "#1c1917";
const DARK_BAR = "#0f0c0a";

/** Today's SignOff values, used as they are when the shop hasn't picked a main colour. */
const STOCK = {
  light: {
    "--color-accent": "#c2410c",
    "--color-accent-dark": "#9a3412",
    "--color-accent-tint": "#fff7ed",
    "--color-on-accent": WHITE,
    "--color-accent-on-bar": "#ea580c",
  },
  dark: {
    "--color-accent": "#fb923c",
    "--color-accent-dark": "#fdba74",
    "--color-accent-tint": "#2a1d12",
    "--color-on-accent": INK,
    "--color-accent-on-bar": "#fb923c",
  },
};

type Tokens = Record<
  | "--color-accent"
  | "--color-accent-dark"
  | "--color-accent-tint"
  | "--color-on-accent"
  | "--color-accent-on-bar"
  | "--color-highlight"
  | "--color-on-highlight",
  string
>;

/** "#C2410C", "c2410c" or "#c41" → "#c2410c". Anything else → null. */
export function normaliseHex(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(v)) return `#${v}`;
  if (/^[0-9a-f]{3}$/.test(v)) return `#${[...v].map((c) => c + c).join("")}`;
  return null;
}

function channels(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** White or ink, whichever reads better on this colour. */
export function textOn(hex: string): string {
  return contrast(hex, WHITE) >= contrast(hex, INK) ? WHITE : INK;
}

/** `amount` of the way from `hex` to `towards` (0 to 1). */
function mix(hex: string, towards: string, amount: number): string {
  const a = channels(hex);
  const b = channels(towards);
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as [number, number, number]);
}

function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = channels(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue / 6, sat, l];
}

function fromHsl([h, sat, l]: [number, number, number]): string {
  if (sat === 0) return toHex([l * 255, l * 255, l * 255]);
  const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat;
  const p = 2 * l - q;
  const part = (t: number) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return toHex([part(h + 1 / 3) * 255, part(h) * 255, part(h - 1 / 3) * 255]);
}

/**
 * A darker or lighter shade of the same colour (same hue), stepped until `ok` passes.
 * Ends at black or white at worst, which always passes the checks used here.
 */
function shiftUntil(hex: string, towards: "darker" | "lighter", ok: (c: string) => boolean): string {
  if (ok(hex)) return hex;
  const [h, sat, l] = toHsl(hex);
  const end = towards === "darker" ? 0 : 1;
  for (let i = 1; i <= 40; i++) {
    const c = fromHsl([h, sat, l + ((end - l) * i) / 40]);
    if (ok(c)) return c;
  }
  return towards === "darker" ? "#000000" : WHITE;
}

const readableText = (c: string) => Math.max(contrast(c, WHITE), contrast(c, INK)) >= 4.5;

function lightAccent(main: string) {
  const accent =
    contrast(main, PAPER) >= 3 && readableText(main) ? main : shiftUntil(main, "darker", (c) => contrast(c, WHITE) >= 4.5);
  const tint = mix(main, WHITE, 0.9);
  return {
    "--color-accent": accent,
    "--color-accent-dark": shiftUntil(accent, "darker", (c) => contrast(c, tint) >= 4.5),
    "--color-accent-tint": tint,
    "--color-on-accent": textOn(accent),
    "--color-accent-on-bar": shiftUntil(main, "lighter", (c) => contrast(c, BAR) >= 4.5),
  };
}

// In dark mode a colour either keeps white text, or becomes a clear light shade with ink text.
// Ink on a mid shade (4.5 to 7) looks like black on grey, so a light shade must reach 7:1.
function darkAccent(main: string) {
  const keeps = contrast(main, DARK_PAPER) >= 3 && (contrast(main, WHITE) >= 4.5 || contrast(main, INK) >= 7);
  const accent = keeps ? main : shiftUntil(main, "lighter", (c) => contrast(c, INK) >= 7);
  const tint = mix(main, DARK_PAPER, 0.85);
  return {
    "--color-accent": accent,
    "--color-accent-dark": shiftUntil(accent, "lighter", (c) => contrast(c, tint) >= 4.5),
    "--color-accent-tint": tint,
    "--color-on-accent": textOn(accent),
    "--color-accent-on-bar": shiftUntil(main, "lighter", (c) => contrast(c, DARK_BAR) >= 4.5),
  };
}

function highlightTokens(highlight: string) {
  const fill = readableText(highlight) ? highlight : shiftUntil(highlight, "darker", (c) => contrast(c, WHITE) >= 4.5);
  return { "--color-highlight": fill, "--color-on-highlight": textOn(fill) };
}

/** CSS colour values for light and dark mode. Null colours mean SignOff's own orange and yellow. */
export function brandTokens(main: string | null, highlight: string | null): { light: Tokens; dark: Tokens } {
  const m = normaliseHex(main);
  const h = highlightTokens(normaliseHex(highlight) ?? BRAND_DEFAULTS.highlight);
  return {
    light: { ...(m ? lightAccent(m) : STOCK.light), ...h },
    dark: { ...(m ? darkAccent(m) : STOCK.dark), ...h },
  };
}

/** Plain-language notes for the Settings preview. Empty when both colours work as they are. */
export function brandWarnings(main: string | null, highlight: string | null): string[] {
  const m = normaliseHex(main);
  const h = normaliseHex(highlight);
  const notes: string[] = [];
  if (m && brandTokens(m, null).light["--color-accent"] !== m) {
    notes.push("This main colour is hard to read on the light background, so buttons and text use a darker shade of it.");
  }
  if (h && brandTokens(null, h).light["--color-highlight"] !== h) {
    notes.push("Text can't be read on this highlight colour, so a darker shade of it is used.");
  }
  if (h && contrast(h, BAR) < 3) notes.push("This highlight is hard to see on the dark top bar. A brighter colour works better.");
  return notes;
}

function block(selector: string, tokens: Tokens): string {
  return `${selector}{${Object.entries(tokens)
    .map(([k, v]) => `${k}:${v}`)
    .join(";")}}`;
}

/**
 * A <style> body that swaps the colours everywhere. The doubled :root beats the defaults in globals.css;
 * `.theme-light` areas (customer page, artwork, TV board) keep the light shades in dark mode.
 * Empty when the shop uses SignOff's own colours.
 */
export function brandCss(main: string | null, highlight: string | null): string {
  if (!normaliseHex(main) && !normaliseHex(highlight)) return "";
  const t = brandTokens(main, highlight);
  return [
    block(":root:root,:root:root .theme-light", t.light),
    block(":root:root.dark", t.dark),
    block(":root:root.dark .theme-light", t.light),
  ].join("");
}

type Rgb = [number, number, number];
const fraction = (hex: string): Rgb => channels(hex).map((c) => Math.round((c / 255) * 1000) / 1000) as Rgb;

/** Fill and text colours for the coloured parts of the proof and quote PDFs, as 0 to 1 values for pdf-lib. */
export function pdfBrand(main: string | null): { fill: Rgb; text: Rgb } {
  const m = normaliseHex(main);
  if (!m) return { fill: [0.07, 0.07, 0.07], text: [1, 1, 1] };
  return { fill: fraction(m), text: textOn(m) === WHITE ? [1, 1, 1] : [0.11, 0.1, 0.09] };
}
