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

  it("uses dark text on a light background", () => {
    for (const s of JOB_STATUSES) {
      expect(JOB_STATUS_PILL[s]).toMatch(/text-\w+-(800|900)/);
      expect(JOB_STATUS_PILL[s]).toMatch(/bg-\w+-(50|100|200)\b/);
    }
  });

  it("uses light text on a dark background in dark mode", () => {
    for (const s of JOB_STATUSES) {
      expect(JOB_STATUS_PILL[s]).toMatch(/dark:text-\w+-200\b/);
      expect(JOB_STATUS_PILL[s]).toMatch(/dark:bg-\w+-(800|950)\b/);
    }
  });

  it("builds the full pill class", () => {
    expect(statusPillClass("quoted")).toBe("rounded-full border px-3 py-1 text-sm font-semibold border-sky-300 bg-sky-100 text-sky-900 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-200");
  });
});

describe("board card edge", () => {
  it("uses a different edge colour per status", () => {
    expect(new Set(JOB_STATUSES.map((s) => JOB_STATUS_EDGE[s])).size).toBe(JOB_STATUSES.length);
    for (const s of JOB_STATUSES) expect(JOB_STATUS_EDGE[s]).toMatch(/^border-l-\w+-\d+$/);
  });
  it("goes red when overdue, whatever the status", () => {
    expect(cardEdgeClass("quoted", false)).toBe("border-l-4 border-l-sky-600");
    expect(cardEdgeClass("quoted", true)).toBe(`border-l-4 ${OVERDUE_EDGE}`);
    expect(cardEdgeClass("in_production", true)).toBe(`border-l-4 ${OVERDUE_EDGE}`);
  });
});
