import { formatLength, type Units } from "@/lib/calc/units";

export const BASE_DISCLAIMER = "Colours on screen are approximate.";

export type Coverage = "full_face" | "lettering" | "backing" | "frame";
const COVERAGE_LABELS: Record<Coverage, string> = {
  full_face: "full face",
  lettering: "lettering",
  backing: "backing",
  frame: "frame",
};

export type TitleBlockInput = {
  shop: { name: string; address: string | null; units: Units };
  job: { jobNumber: string; title: string };
  customer: { name: string; contactName?: string | null; phone?: string | null };
  site: { address: string } | null;
  /** Initials of the person who made the proof. */
  preparedBy?: string | null;
  proof: { revision: string; date: Date; disclaimer: string | null };
  items: {
    name: string;
    widthMm: number;
    heightMm: number;
    qty: number;
    fixing: string | null;
    materials: { name: string; coverage: Coverage; colourCode: string | null }[];
  }[];
};

export type TitleBlock = {
  shopName: string;
  shopAddress: string | null;
  fields: { label: string; value: string }[];
  items: { name: string; size: string; qty: string; fixing: string | null; materials: string[] }[];
  /** Small print along the bottom. The shop's own text, or the standard colour line. */
  disclaimer: string;
  /** The bottom strip, laid out like a sign shop's usual proof sheet. */
  strip: {
    client: string;
    location: string;
    preparedBy: string;
    date: string;
    contact: string;
    version: string;
    jobNumber: string;
  };
  /** Red warning above the strip about colour matching. */
  colourNote: string[];
  /** "Please proof read" box text. */
  proofReadNote: string;
};

export const COLOUR_NOTE = [
  "Colours may vary during production, as digital colour references such as CMYK, RGB and HEX codes are not reliable for accurate physical colour matching.",
  "To achieve the closest possible match, a Pantone (PMS) reference or physical colour sample must be supplied; however, exact colour reproduction cannot be guaranteed.",
];

function proofReadNote(shopName: string) {
  return (
    `Please check all details carefully for spelling, contact details, accuracy of colours, etc. ${shopName} will not be liable ` +
    "for any errors or inaccuracies subsequently discovered in the artwork after production has started. Care has been taken " +
    "to follow your instructions, however final responsibility for the accuracy of artwork lies with you. Production of your " +
    "order will not commence until all artwork details are approved."
  );
}

/** "jake.morris@…" → "JM", "eden@…" → "ED". */
export function initialsFrom(email: string): string {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._\-+]+/).filter((p) => /[a-z]/i.test(p));
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase();
  return parts
    .slice(0, 3)
    .map((p) => p.replace(/[^a-z]/gi, "")[0] ?? "")
    .join("")
    .toUpperCase();
}

function formatSize(widthMm: number, heightMm: number, units: Units): string {
  if (units === "mm") return `${Math.round(widthMm)} × ${Math.round(heightMm)} mm`;
  return `${formatLength(widthMm, "in")} × ${formatLength(heightMm, "in")}`;
}

/** Sign items as printed: size in the shop's units, "× qty", and each material with its colour code. */
export function formatSignItems(items: TitleBlockInput["items"], units: Units): TitleBlock["items"] {
  return items.map((item) => ({
    name: item.name,
    size: formatSize(item.widthMm, item.heightMm, units),
    qty: `× ${item.qty}`,
    fixing: item.fixing,
    materials: item.materials.map((m) => `${m.name} (${COVERAGE_LABELS[m.coverage]})${m.colourCode ? `: ${m.colourCode}` : ""}`),
  }));
}

export function buildTitleBlock(input: TitleBlockInput): TitleBlock {
  const date = input.proof.date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Australia/Brisbane",
  });
  const fields = [
    { label: "Job", value: input.job.jobNumber },
    { label: "Project", value: input.job.title },
    { label: "Customer", value: input.customer.name },
    ...(input.site ? [{ label: "Site", value: input.site.address }] : []),
    { label: "Revision", value: `Rev ${input.proof.revision}` },
    { label: "Date", value: date },
  ];
  const disclaimer = input.proof.disclaimer?.trim() || BASE_DISCLAIMER;
  const numericDate = input.proof.date.toLocaleDateString("en-AU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Australia/Brisbane",
  });
  const contact = [input.customer.contactName, input.customer.phone].map((v) => v?.trim()).filter(Boolean).join(" ");

  return {
    shopName: input.shop.name,
    shopAddress: input.shop.address,
    fields,
    items: formatSignItems(input.items, input.shop.units),
    disclaimer,
    strip: {
      client: input.customer.name,
      location: input.site?.address ?? "",
      preparedBy: input.preparedBy?.trim() ?? "",
      date: numericDate,
      contact,
      version: `Rev ${input.proof.revision}`,
      jobNumber: input.job.jobNumber,
    },
    colourNote: COLOUR_NOTE,
    proofReadNote: proofReadNote(input.shop.name),
  };
}
