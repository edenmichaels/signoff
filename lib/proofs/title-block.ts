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
  customer: { name: string };
  site: { address: string } | null;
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
  disclaimer: string;
};

function formatSize(widthMm: number, heightMm: number, units: Units): string {
  if (units === "mm") return `${Math.round(widthMm)} × ${Math.round(heightMm)} mm`;
  return `${formatLength(widthMm, "in")} × ${formatLength(heightMm, "in")}`;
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
  const custom = input.proof.disclaimer?.trim();
  const disclaimer =
    custom && custom.includes(BASE_DISCLAIMER) ? custom : [BASE_DISCLAIMER, custom].filter(Boolean).join(" ");

  return {
    shopName: input.shop.name,
    shopAddress: input.shop.address,
    fields,
    items: input.items.map((item) => ({
      name: item.name,
      size: formatSize(item.widthMm, item.heightMm, input.shop.units),
      qty: `× ${item.qty}`,
      fixing: item.fixing,
      materials: item.materials.map(
        (m) => `${m.name} (${COVERAGE_LABELS[m.coverage]})${m.colourCode ? `: ${m.colourCode}` : ""}`,
      ),
    })),
    disclaimer,
  };
}
