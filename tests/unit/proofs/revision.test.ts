import { describe, expect, it } from "vitest";
import { nextRevision, revisionLetter } from "@/lib/proofs/revision";

describe("revision letters", () => {
  it("goes A, B, C … Z, then AA, AB", () => {
    expect(revisionLetter(0)).toBe("A");
    expect(revisionLetter(1)).toBe("B");
    expect(revisionLetter(25)).toBe("Z");
    expect(revisionLetter(26)).toBe("AA");
    expect(revisionLetter(27)).toBe("AB");
  });

  it("picks the letter after the latest revision", () => {
    expect(nextRevision([])).toBe("A");
    expect(nextRevision(["A"])).toBe("B");
    expect(nextRevision(["B", "A", "C"])).toBe("D");
    expect(nextRevision(["Z"])).toBe("AA");
  });
});
