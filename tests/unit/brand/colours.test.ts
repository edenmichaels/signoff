import { describe, expect, it } from "vitest";
import {
  BRAND_DEFAULTS,
  brandCss,
  brandTokens,
  brandWarnings,
  contrast,
  normaliseHex,
  pdfBrand,
  textOn,
} from "@/lib/brand/colours";

const PAPER = "#faf7f2";
const DARK_PAPER = "#17130f";
const BAR = "#1c1917";

describe("normaliseHex", () => {
  it("accepts the ways people type colours and stores lowercase #rrggbb", () => {
    expect(normaliseHex("#C2410C")).toBe("#c2410c");
    expect(normaliseHex("c2410c")).toBe("#c2410c");
    expect(normaliseHex(" #0a5 ")).toBe("#00aa55");
  });
  it("rejects anything that isn't a hex colour", () => {
    expect(normaliseHex("red")).toBeNull();
    expect(normaliseHex("#12345")).toBeNull();
    expect(normaliseHex("")).toBeNull();
    expect(normaliseHex(null)).toBeNull();
  });
});

describe("contrast", () => {
  it("matches the WCAG numbers for black and white", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrast("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // Today's orange with white text: 5.2:1, as noted in globals.css.
    expect(contrast("#c2410c", "#ffffff")).toBeCloseTo(5.18, 1);
  });
  it("picks white text on dark colours and ink on light ones", () => {
    expect(textOn("#1f5fd6")).toBe("#ffffff");
    expect(textOn("#facc15")).toBe("#1c1917");
  });
});

describe("brandTokens", () => {
  it("keeps SignOff orange exactly when nothing is set", () => {
    const t = brandTokens(null, null);
    expect(t.light["--color-accent"]).toBe(BRAND_DEFAULTS.main);
    expect(t.light["--color-on-accent"]).toBe("#ffffff");
    expect(t.light["--color-highlight"]).toBe(BRAND_DEFAULTS.highlight);
    expect(t.light["--color-on-highlight"]).toBe("#1c1917");
  });

  // Real shop colours: a navy, a lime green, a pale yellow, a mid red.
  for (const main of ["#14213d", "#8bc34a", "#fff59d", "#e53935", "#c2410c", "#4a4a4a", "#2e7d32", "#000000", "#ffffff"]) {
    it(`keeps text readable with ${main}`, () => {
      const t = brandTokens(main, "#facc15");
      // Buttons: their text on the main colour.
      expect(contrast(t.light["--color-accent"], t.light["--color-on-accent"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.dark["--color-accent"], t.dark["--color-on-accent"])).toBeGreaterThanOrEqual(4.5);
      // The main colour as a mark (required *, focus ring, underline) on the page.
      expect(contrast(t.light["--color-accent"], PAPER)).toBeGreaterThanOrEqual(3);
      expect(contrast(t.dark["--color-accent"], DARK_PAPER)).toBeGreaterThanOrEqual(3);
      // "Off" in the SignOff name, on the dark top bar.
      expect(contrast(t.light["--color-accent-on-bar"], BAR)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.dark["--color-accent-on-bar"], "#0f0c0a")).toBeGreaterThanOrEqual(4.5);
      // Dark mode never shows ink on a murky mid shade ("black on grey").
      if (t.dark["--color-on-accent"] === "#1c1917") expect(contrast(t.dark["--color-accent"], "#1c1917")).toBeGreaterThanOrEqual(7);
      // Small text in the darker shade, on the pale tint.
      expect(contrast(t.light["--color-accent-dark"], t.light["--color-accent-tint"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.dark["--color-accent-dark"], t.dark["--color-accent-tint"])).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("uses the exact company colour when it is already readable", () => {
    expect(brandTokens("#14213d", null).light["--color-accent"]).toBe("#14213d");
  });

  it("darkens a very pale colour on the light page", () => {
    const t = brandTokens("#fff59d", null);
    expect(t.light["--color-accent"]).not.toBe("#fff59d");
  });

  it("puts readable text on any highlight", () => {
    for (const h of ["#facc15", "#00bcd4", "#311b92"]) {
      const t = brandTokens(null, h);
      expect(contrast(t.light["--color-highlight"], t.light["--color-on-highlight"])).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("brandWarnings", () => {
  it("says nothing for colours that work as they are", () => {
    expect(brandWarnings("#c2410c", "#facc15")).toEqual([]);
    expect(brandWarnings(null, null)).toEqual([]);
  });
  it("explains when a pale main colour gets darkened", () => {
    expect(brandWarnings("#fff59d", null).join(" ")).toMatch(/darker shade/);
  });
  it("warns when the highlight disappears on the dark top bar", () => {
    expect(contrast("#311b92", BAR)).toBeLessThan(3);
    expect(brandWarnings(null, "#311b92").join(" ")).toMatch(/top bar/);
  });
});

describe("brandCss", () => {
  it("is empty for the default look, so nothing changes", () => {
    expect(brandCss(null, null)).toBe("");
  });
  it("sets light, dark and always-light areas, and only hex values get in", () => {
    const css = brandCss("#14213d", "#ffd166");
    expect(css).toContain(":root:root,:root:root .theme-light{");
    expect(css).toContain(":root:root.dark{");
    expect(css).toContain(":root:root.dark .theme-light{");
    expect(css).toContain("--color-accent:#14213d");
    expect(css).not.toMatch(/[<>]/);
  });
  it("ignores bad stored values", () => {
    expect(brandCss("</style><script>", "nope")).toBe("");
  });
});

describe("pdfBrand", () => {
  it("is black with white text when no colour is set, like the shop's proof template", () => {
    expect(pdfBrand(null)).toEqual({ fill: [0.07, 0.07, 0.07], text: [1, 1, 1] });
  });
  it("uses the company colour and readable text on it", () => {
    const b = pdfBrand("#fff59d");
    expect(b.fill[0]).toBeCloseTo(1, 2);
    expect(b.text).toEqual([0.11, 0.1, 0.09]);
  });
});
