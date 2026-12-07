import { describe, expect, it } from "vitest";
import { checkArtworkFile, CDR_MESSAGE, MAX_ARTWORK_BYTES } from "@/lib/proofs/artwork-file";

const MB = 1024 * 1024;

describe("artwork file checks", () => {
  it.each([
    ["logo.pdf", "pdf"],
    ["fascia.AI", "pdf"],
    ["sign.svg", "svg"],
    ["photo.png", "png"],
    ["photo.jpg", "jpg"],
    ["photo.JPEG", "jpg"],
  ])("accepts %s as %s", (name, kind) => {
    const r = checkArtworkFile({ name, size: 2 * MB });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.kind).toBe(kind);
  });

  it("explains how to export CorelDRAW files", () => {
    const r = checkArtworkFile({ name: "Shopfront.cdr", size: MB });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toBe(CDR_MESSAGE);
    expect(CDR_MESSAGE).toBe("Export from CorelDRAW as PDF or SVG and upload that.");
  });

  it.each(["notes.docx", "archive.zip", "run.exe", "noextension", "design.psd"])(
    "rejects %s",
    (name) => {
      const r = checkArtworkFile({ name, size: MB });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).toMatch(/PDF, AI, SVG, PNG or JPG/);
    },
  );

  it("rejects files over 100 MB", () => {
    expect(checkArtworkFile({ name: "big.pdf", size: MAX_ARTWORK_BYTES }).ok).toBe(true);
    const r = checkArtworkFile({ name: "big.pdf", size: MAX_ARTWORK_BYTES + 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/100 MB/);
  });

  it("rejects empty files", () => {
    expect(checkArtworkFile({ name: "empty.pdf", size: 0 }).ok).toBe(false);
  });
});
