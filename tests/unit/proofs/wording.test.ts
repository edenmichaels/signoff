import { describe, expect, it } from "vitest";
import { proofWords } from "@/lib/proofs/wording";

describe("proofWords", () => {
  it("keeps the sign wording the builder always had", () => {
    expect(proofWords("sign")).toEqual({
      steps: "Upload the artwork → set its real size → add the signs → Create PDF to check it → Send to the customer.",
      intro: "A proof is the drawing your customer checks and approves before you make the sign.",
      artworkTitle: "1. Artwork",
      artworkHelp: "The design file. PDF, AI (saved PDF-compatible) or SVG stays sharp at any size. CorelDRAW: export as PDF or SVG first.",
      noArtwork: "No artwork yet. Upload the design: PDF, AI (saved PDF-compatible), SVG, PNG or JPG, up to 100 MB. CorelDRAW: export as PDF or SVG first.",
      sizeTitle: "2. Real size",
      sizeHelp: "The finished size of the sign on the wall, not the file's size. It sets the scale drawing and the materials.",
      scaleHelp: "Scale 1:20 means 1 mm on the printed proof is 20 mm on the real sign.",
      itemsTitle: "3. Signs and materials",
      itemsIntro: "List each sign and what it's made of. These go in the title block. The first sign follows the artwork size above.",
      noItems: "No signs yet.",
      item: "sign",
      mockupTitle: "4. Mock-up on a site photo (optional)",
      mockupHelp: "A picture of the sign on the building so the customer can imagine it. It isn't to scale.",
      mockupIntro: "Add a photo of the site (JPG or PNG, taken straight on) and place the artwork on it so the customer can picture it.",
      choosePhoto: "Choose site photo",
      photoError: "Site photos need to be JPG or PNG. On iPhone, set the camera to 'Most Compatible' or share the photo as JPG.",
      shareText: "Here's your sign proof to check:",
      pdfNeeds: "Create PDF works once the artwork and its real size are in.",
    });
  });

  it("talks about the wrap design, panels and the vehicle on a car job", () => {
    const w = proofWords("vehicle");
    expect(w.artworkTitle).toBe("1. Wrap design");
    expect(w.itemsTitle).toBe("3. Panels and materials");
    expect(w.item).toBe("panel");
    expect(w.mockupTitle).toBe("4. Mock-up on a photo of the vehicle (optional)");
    expect(w.shareText).toContain("vehicle wrap proof");
  });

  it("never mentions a sign in the car wording", () => {
    for (const text of Object.values(proofWords("vehicle"))) expect(text).not.toMatch(/\bsigns?\b/i);
  });
});
