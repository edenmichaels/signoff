import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { JOB_STATUSES } from "@/lib/jobs/status";
import { JOB_STATUS_DOT, JOB_STATUS_EDGE, JOB_STATUS_PILL, OVERDUE_EDGE, cardEdgeClass, statusPillClass } from "@/lib/jobs/status-style";

describe("job status colours", () => {
  it("gives every status a pill and a dot", () => {
    for (const s of JOB_STATUSES) {
      expect(JOB_STATUS_PILL[s]).toMatch(/bg-\S+/);
      expect(JOB_STATUS_PILL[s]).toMatch(/text-\S+/);
      expect(JOB_STATUS_DOT[s]).toMatch(/^bg-\S+$/);
    }
    expect(Object.keys(JOB_STATUS_PILL).sort()).toEqual([...JOB_STATUSES].sort());
  });

  it("uses a different colour for each status", () => {
    expect(new Set(JOB_STATUSES.map((s) => JOB_STATUS_PILL[s])).size).toBe(JOB_STATUSES.length);
    expect(new Set(JOB_STATUSES.map((s) => JOB_STATUS_DOT[s])).size).toBe(JOB_STATUSES.length);
  });

  it("each solid chip's text passes WCAG AA (4.5:1) on its stage colour from globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    const theme = css.slice(css.indexOf("@theme"), css.indexOf("}", css.indexOf("@theme")));
    for (const s of JOB_STATUSES) {
      const hex = theme.match(new RegExp(`--color-stage-${s}: (#[0-9a-f]{6})`))?.[1];
      expect(hex, s).toBeDefined();
      const text = JOB_STATUS_PILL[s].includes("text-white") ? "#ffffff" : "#1c1917";
      expect(contrast(hex!, text), s).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("builds the full pill class", () => {
    expect(statusPillClass("quoted")).toBe("rounded-md border px-2.5 py-1 text-sm font-bold border-transparent bg-stage-quoted text-white");
  });
});

describe("board card edge", () => {
  it("uses a different edge colour per status", () => {
    expect(new Set(JOB_STATUSES.map((s) => JOB_STATUS_EDGE[s])).size).toBe(JOB_STATUSES.length);
    for (const s of JOB_STATUSES) expect(JOB_STATUS_EDGE[s]).toBe(`border-l-stage-${s}`);
  });
  it("goes red when overdue, whatever the status", () => {
    expect(cardEdgeClass("quoted", false)).toBe("border-l-4 border-l-stage-quoted");
    expect(cardEdgeClass("quoted", true)).toBe(`border-l-4 ${OVERDUE_EDGE}`);
    expect(cardEdgeClass("in_production", true)).toBe(`border-l-4 ${OVERDUE_EDGE}`);
  });
});

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
