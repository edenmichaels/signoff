/** Common Australian sign materials for a new shop to start from. Prices are left blank for the shop to fill in. */

/** Placeholder supplier name: the shop swaps it for its own supplier before importing. */
export const STARTER_SUPPLIER = "My supplier";

const HEADERS = [
  "Category", "Supplier", "Name", "Supplier code", "Colour", "Colour code", "Roll width mm", "Roll length m",
  "Sheet w mm", "Sheet h mm", "Length mm", "Price", "Price unit", "Indoor outdoor", "Film type", "Needs laminate outdoors",
] as const;

type StarterItem = {
  category: string;
  name: string;
  colour?: string;
  roll?: [widthMm: number, lengthM: number];
  sheet?: [wMm: number, hMm: number];
  lengthMm?: number;
  unit: "per lm" | "per roll" | "per sheet" | "per length" | "each";
  use?: "indoor" | "outdoor" | "both";
  film?: "cast" | "calendered";
  laminate?: boolean;
};

export const STARTER_ITEMS: StarterItem[] = [
  { category: "ACM", name: "ACM 3 mm white/white 2440 x 1220", colour: "White", sheet: [2440, 1220], unit: "per sheet", use: "outdoor" },
  { category: "ACM", name: "ACM 3 mm white/white 3050 x 1500", colour: "White", sheet: [3050, 1500], unit: "per sheet", use: "outdoor" },
  { category: "ACM", name: "ACM 3 mm black/black 2440 x 1220", colour: "Black", sheet: [2440, 1220], unit: "per sheet", use: "outdoor" },
  { category: "Acrylic", name: "Acrylic clear 3 mm 2440 x 1220", colour: "Clear", sheet: [2440, 1220], unit: "per sheet", use: "both" },
  { category: "Acrylic", name: "Acrylic opal 3 mm 2440 x 1220", colour: "Opal", sheet: [2440, 1220], unit: "per sheet", use: "both" },
  { category: "Corflute", name: "Corflute 5 mm white 2440 x 1220", colour: "White", sheet: [2440, 1220], unit: "per sheet", use: "outdoor" },
  { category: "PVC foam board", name: "Foamed PVC 3 mm white 2440 x 1220", colour: "White", sheet: [2440, 1220], unit: "per sheet", use: "indoor" },
  { category: "PVC foam board", name: "Foamed PVC 5 mm white 2440 x 1220", colour: "White", sheet: [2440, 1220], unit: "per sheet", use: "indoor" },
  { category: "Polycarbonate", name: "Polycarbonate clear 3 mm 2440 x 1220", colour: "Clear", sheet: [2440, 1220], unit: "per sheet", use: "outdoor" },
  { category: "Vinyl", name: "Cast cut vinyl gloss white 1220 mm", colour: "White", roll: [1220, 45.7], unit: "per lm", use: "outdoor", film: "cast" },
  { category: "Vinyl", name: "Cast cut vinyl gloss black 1220 mm", colour: "Black", roll: [1220, 45.7], unit: "per lm", use: "outdoor", film: "cast" },
  { category: "Vinyl", name: "Calendered cut vinyl gloss white 1260 mm", colour: "White", roll: [1260, 50], unit: "per lm", use: "outdoor", film: "calendered" },
  { category: "Print media", name: "Cast print vinyl gloss white 1370 mm", colour: "White", roll: [1370, 50], unit: "per roll", use: "outdoor", film: "cast", laminate: true },
  { category: "Print media", name: "Calendered print vinyl gloss white 1370 mm", colour: "White", roll: [1370, 50], unit: "per roll", use: "outdoor", film: "calendered", laminate: true },
  { category: "Print media", name: "Calendered print vinyl gloss white 1520 mm", colour: "White", roll: [1520, 50], unit: "per roll", use: "outdoor", film: "calendered", laminate: true },
  { category: "Laminates", name: "Cast laminate gloss clear 1370 mm", colour: "Clear", roll: [1370, 50], unit: "per roll", use: "outdoor", film: "cast" },
  { category: "Laminates", name: "Calendered laminate gloss clear 1370 mm", colour: "Clear", roll: [1370, 50], unit: "per roll", use: "outdoor", film: "calendered" },
  { category: "Laminates", name: "Calendered laminate matt clear 1520 mm", colour: "Clear", roll: [1520, 45.7], unit: "per roll", use: "outdoor", film: "calendered" },
  { category: "Application tape", name: "Paper application tape medium tack 1220 mm", roll: [1220, 91.4], unit: "per roll" },
  { category: "Application tape", name: "Clear application tape medium tack 1220 mm", roll: [1220, 91.4], unit: "per roll" },
  { category: "Aluminium lengths", name: "Aluminium angle 25 x 25 x 3 mm 6.5 m", lengthMm: 6500, unit: "per length" },
  { category: "Aluminium lengths", name: "Aluminium square tube 25 x 25 x 1.6 mm 6.5 m", lengthMm: 6500, unit: "per length" },
  { category: "Fixings and tapes", name: "Aluminium pop rivets 4.8 mm (box of 500)", unit: "each" },
  { category: "Fixings and tapes", name: "Self-drilling screws 10g x 16 mm (box of 1000)", unit: "each" },
  { category: "Fixings and tapes", name: "Double-sided foam tape 19 mm x 33 m roll", unit: "each" },
];

function cell(v: string | number | undefined): string {
  const s = v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** The starter list as a products CSV in the same layout as the blank template. */
export function starterListCsv(): string {
  const rows = STARTER_ITEMS.map((m) =>
    [
      m.category, STARTER_SUPPLIER, m.name, "", m.colour, "", m.roll?.[0], m.roll?.[1], m.sheet?.[0], m.sheet?.[1], m.lengthMm,
      "", m.unit, m.use, m.film, m.laminate ? "yes" : m.film ? "no" : "",
    ].map(cell).join(","),
  );
  return [HEADERS.join(","), ...rows].join("\n") + "\n";
}
