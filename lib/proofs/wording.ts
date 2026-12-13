import type { JobType } from "@/lib/jobs/job-type";

/** The words the proof builder uses, so a car job talks about a wrap design, panels and the vehicle instead of a sign. */
export type ProofWords = {
  steps: string;
  intro: string;
  artworkTitle: string;
  artworkHelp: string;
  noArtwork: string;
  sizeTitle: string;
  sizeHelp: string;
  scaleHelp: string;
  itemsTitle: string;
  itemsIntro: string;
  noItems: string;
  item: string;
  mockupTitle: string;
  mockupHelp: string;
  mockupIntro: string;
  choosePhoto: string;
  photoError: string;
  shareText: string;
  pdfNeeds: string;
};

const FILE_TYPES = "PDF, AI (saved PDF-compatible), SVG, PNG or JPG, up to 100 MB. CorelDRAW: export as PDF or SVG first.";
const IPHONE = " On iPhone, set the camera to 'Most Compatible' or share the photo as JPG.";

const SIGN: ProofWords = {
  steps: "Upload the artwork → set its real size → add the signs → Create PDF to check it → Send to the customer.",
  intro: "A proof is the drawing your customer checks and approves before you make the sign.",
  artworkTitle: "1. Artwork",
  artworkHelp: "The design file. PDF, AI (saved PDF-compatible) or SVG stays sharp at any size. CorelDRAW: export as PDF or SVG first.",
  noArtwork: `No artwork yet. Upload the design: ${FILE_TYPES}`,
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
  photoError: `Site photos need to be JPG or PNG.${IPHONE}`,
  shareText: "Here's your sign proof to check:",
  pdfNeeds: "Create PDF works once the artwork and its real size are in.",
};

const VEHICLE: ProofWords = {
  steps: "Upload the wrap design → add the panels → put it on a photo of the vehicle → Create PDF to check it → Send to the customer.",
  intro: "A proof is the drawing your customer checks and approves before you print and wrap the vehicle.",
  artworkTitle: "1. Wrap design",
  artworkHelp: "The wrap design file, flat or on a vehicle outline. PDF, AI (saved PDF-compatible) or SVG stays sharp. CorelDRAW: export as PDF or SVG first.",
  noArtwork: `No wrap design yet. Upload it: ${FILE_TYPES}`,
  sizeTitle: "2. Real size (optional)",
  sizeHelp: "The overall size of the printed design, if you know it. It sets the scale drawing.",
  scaleHelp: "Scale 1:20 means 1 mm on the printed proof is 20 mm on the vehicle.",
  itemsTitle: "3. Panels and materials",
  itemsIntro: "List each panel (e.g. driver side, bonnet, rear doors), its size and the film and laminate. These go in the title block.",
  noItems: "No panels yet.",
  item: "panel",
  mockupTitle: "4. Mock-up on a photo of the vehicle (optional)",
  mockupHelp: "A picture of the design on the customer's vehicle so they can imagine it. It isn't to scale.",
  mockupIntro: "Add a photo of the vehicle (JPG or PNG, side on) and place the design on it so the customer can picture it.",
  choosePhoto: "Choose vehicle photo",
  photoError: `Vehicle photos need to be JPG or PNG.${IPHONE}`,
  shareText: "Here's your vehicle wrap proof to check:",
  pdfNeeds: "Create PDF works once the wrap design is in.",
};

export function proofWords(jobType: JobType): ProofWords {
  return jobType === "vehicle" ? VEHICLE : SIGN;
}
