import { describe, expect, it } from "vitest";
import { GLOSSARY } from "@/lib/help/glossary";

describe("help glossary", () => {
  it("has each term once", () => {
    const terms = GLOSSARY.map((g) => g.term.toLowerCase());
    expect(new Set(terms).size).toBe(terms.length);
  });

  it("is in alphabetical order", () => {
    const terms = GLOSSARY.map((g) => g.term);
    const sorted = [...terms].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
    expect(terms).toEqual(sorted);
  });

  it.each(GLOSSARY.map((g) => [g.term, g.meaning]))("keeps the meaning of %s to 25 words or fewer", (_term, meaning) => {
    expect(meaning.trim().split(/\s+/).length).toBeLessThanOrEqual(25);
  });
});
