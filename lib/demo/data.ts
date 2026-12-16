/**
 * Made-up data for a demo shop, so the app can be shown with a full board.
 * Every business, person, phone number and address here is invented. Emails use the
 * reserved ".example" domain, so nothing can ever reach a real inbox.
 * Pure and repeatable: the same day always gives the same data. Dates are set around that day.
 */
import type { JobStatus } from "@/lib/jobs/status";

export type DemoSupplier = { key: string; name: string; branch: string; phone: string; email: string; website: string | null; address: string };

type PriceUnit = "per_lm" | "per_roll" | "per_sheet" | "per_length" | "per_unit";

export type DemoProduct = {
  key: string;
  category: string;
  supplier: string;
  name: string;
  supplier_code: string;
  colour_name: string | null;
  roll_width_mm: number | null;
  roll_length_m: number | null;
  sheet_w_mm: number | null;
  sheet_h_mm: number | null;
  length_mm: number | null;
  price_minor: number;
  price_unit: PriceUnit;
  indoor_outdoor: "indoor" | "outdoor" | "both" | null;
  life_years: number | null;
  needs_laminate_outdoors: boolean;
  film_type: "cast" | "calendered" | null;
};

export type DemoCustomer = {
  key: string;
  name: string;
  contact_name: string;
  email: string;
  phone: string;
  billing_address: string;
  sites: string[];
};

export type DemoQuoteLine = {
  sign_type: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  product: string | null;
  material_name: string;
  vinyl_m2: number;
  vinyl_product: string | null;
  labour_hours: number;
};

export type DemoJob = {
  customer: string;
  /** Index into the customer's sites, or null for work done in the shop. */
  site: number | null;
  title: string;
  status: JobStatus;
  due_date: string | null;
  notes: string | null;
  is_outdoor: boolean;
  job_type: "sign" | "vehicle";
  vehicle_make_model: string | null;
  vehicle_colour: string | null;
  vehicle_rego: string | null;
  wrap_coverage: "full" | "half" | "decals" | null;
  install_date: string | null;
  deposit_paid_at: string | null;
  deposit_paid_amount: number | null;
  quote: DemoQuoteLine[];
};

export type DemoOrder = {
  supplier: string;
  notes: string;
  lines: { product: string; qty: number; unit: string; unit_price_minor: number; line_total_minor: number }[];
};

export type DemoData = {
  shop: { name: string; address: string; labour_rate_minor: number; markup_pct: number; deposit_percent: number };
  suppliers: DemoSupplier[];
  products: DemoProduct[];
  customers: DemoCustomer[];
  jobs: DemoJob[];
  orders: DemoOrder[];
};

const S = (key: string, name: string, branch: string, phone: string, address: string): DemoSupplier => ({
  key,
  name,
  branch,
  phone,
  email: `orders@${key}.example`,
  website: null,
  address,
});

const SUPPLIERS: DemoSupplier[] = [
  S("rollright", "RollRight Sign Supplies", "Eagle Farm", "07 3010 0101", "12 Lavarack Ave, Eagle Farm QLD 4009"),
  S("panelpro", "PanelPro Sheet Co", "Rocklea", "07 3010 0102", "88 Ipswich Rd, Rocklea QLD 4106"),
  S("brightfilm", "BrightFilm Distributors", "Springwood", "07 3010 0103", "5 Murrays Rd, Springwood QLD 4127"),
  S("wrapworks", "WrapWorks Trade Centre", "Brendale", "07 3010 0104", "21 Kremzow Rd, Brendale QLD 4500"),
  S("clearview", "ClearView Window Films", "Coorparoo", "07 3010 0105", "301 Old Cleveland Rd, Coorparoo QLD 4151"),
  S("alutrade", "AluTrade Extrusions", "Acacia Ridge", "07 3010 0106", "14 Beatty Rd, Acacia Ridge QLD 4110"),
  S("glowline", "GlowLine LED Supply", "Virginia", "07 3010 0107", "9 Bellwood St, Virginia QLD 4014"),
  S("fixit", "FixIt Fasteners", "Northgate", "07 3010 0108", "60 Toombul Rd, Northgate QLD 4013"),
  S("acrylicart", "Acrylic Art Plastics", "Salisbury", "07 3010 0109", "33 Lillian Ave, Salisbury QLD 4107"),
  S("magnamedia", "MagnaMedia Signs", "Capalaba", "07 3010 0110", "4 Redland Bay Rd, Capalaba QLD 4157"),
  S("inkstone", "Inkstone Print Media", "Geebung", "07 3010 0111", "17 Robinson Rd, Geebung QLD 4034"),
  S("coastal", "Coastal Sign Wholesale", "Burleigh Heads", "07 5510 0112", "2 Kortum Dr, Burleigh Heads QLD 4220"),
  S("sunshine", "Sunshine Sheet & Board", "Kunda Park", "07 5410 0113", "11 Enterprise St, Kunda Park QLD 4556"),
  S("metroboard", "Metro Board Supplies", "Darra", "07 3010 0114", "45 Station Rd, Darra QLD 4076"),
  S("tapetown", "Tape Town Industrial", "Yatala", "07 3010 0115", "6 Darlington Dr, Yatala QLD 4207"),
  S("signhub", "SignHub Trade", "Toowoomba", "07 4610 0116", "120 Anzac Ave, Toowoomba QLD 4350"),
  S("vividvinyl", "Vivid Vinyl Co", "Morningside", "07 3010 0117", "77 Lytton Rd, Morningside QLD 4170"),
  S("steelfix", "SteelFix Structures", "Wacol", "07 3010 0118", "3 Boundary Rd, Wacol QLD 4076"),
  S("pixelpanel", "PixelPanel Composites", "Slacks Creek", "07 3010 0119", "50 Kingston Rd, Slacks Creek QLD 4127"),
  S("bayside", "Bayside Signs Direct", "Wynnum", "07 3010 0120", "19 Tingal Rd, Wynnum QLD 4178"),
];

type P = Partial<DemoProduct> & Pick<DemoProduct, "key" | "category" | "supplier" | "name" | "price_minor" | "price_unit">;
const prod = (p: P): DemoProduct => ({
  supplier_code: p.key.toUpperCase(),
  colour_name: null,
  roll_width_mm: null,
  roll_length_m: null,
  sheet_w_mm: null,
  sheet_h_mm: null,
  length_mm: null,
  indoor_outdoor: null,
  life_years: null,
  needs_laminate_outdoors: false,
  film_type: null,
  ...p,
});
const roll = (w: number, l: number) => ({ roll_width_mm: w, roll_length_m: l });
const sheet = (w: number, h: number) => ({ sheet_w_mm: w, sheet_h_mm: h });

const PRODUCTS: DemoProduct[] = [
  // Cut vinyl
  prod({ key: "v-cast-white", category: "Vinyl", supplier: "rollright", name: "Cast cut vinyl gloss white 1220 mm", colour_name: "White", ...roll(1220, 45.7), price_minor: 1650, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 8, film_type: "cast" }),
  prod({ key: "v-cast-black", category: "Vinyl", supplier: "rollright", name: "Cast cut vinyl gloss black 1220 mm", colour_name: "Black", ...roll(1220, 45.7), price_minor: 1650, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 8, film_type: "cast" }),
  prod({ key: "v-cast-red", category: "Vinyl", supplier: "vividvinyl", name: "Cast cut vinyl tomato red 1220 mm", colour_name: "Tomato red", ...roll(1220, 45.7), price_minor: 1790, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 8, film_type: "cast" }),
  prod({ key: "v-cast-blue", category: "Vinyl", supplier: "vividvinyl", name: "Cast cut vinyl brilliant blue 1220 mm", colour_name: "Brilliant blue", ...roll(1220, 45.7), price_minor: 1790, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 8, film_type: "cast" }),
  prod({ key: "v-cal-white", category: "Vinyl", supplier: "bayside", name: "Calendered cut vinyl gloss white 1260 mm", colour_name: "White", ...roll(1260, 50), price_minor: 820, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 5, film_type: "calendered" }),
  prod({ key: "v-cal-yellow", category: "Vinyl", supplier: "bayside", name: "Calendered cut vinyl signal yellow 1260 mm", colour_name: "Signal yellow", ...roll(1260, 50), price_minor: 860, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 5, film_type: "calendered" }),
  prod({ key: "v-reflective", category: "Vinyl", supplier: "signhub", name: "Engineer grade reflective white 1220 mm", colour_name: "White", ...roll(1220, 45.7), price_minor: 3400, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 7 }),
  // Print media and laminate
  prod({ key: "pm-cast", category: "Print media", supplier: "inkstone", name: "Cast print vinyl gloss white 1370 mm", colour_name: "White", ...roll(1370, 50), price_minor: 74500, price_unit: "per_roll", indoor_outdoor: "outdoor", life_years: 7, needs_laminate_outdoors: true, film_type: "cast" }),
  prod({ key: "pm-cal", category: "Print media", supplier: "inkstone", name: "Calendered print vinyl gloss white 1370 mm", colour_name: "White", ...roll(1370, 50), price_minor: 31900, price_unit: "per_roll", indoor_outdoor: "outdoor", life_years: 5, needs_laminate_outdoors: true, film_type: "calendered" }),
  prod({ key: "pm-banner", category: "Print media", supplier: "coastal", name: "PVC banner 440 gsm 1600 mm", colour_name: "White", ...roll(1600, 50), price_minor: 790, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 3 }),
  prod({ key: "pm-poster", category: "Print media", supplier: "inkstone", name: "Satin poster paper 200 gsm 1067 mm", colour_name: "White", ...roll(1067, 30), price_minor: 9800, price_unit: "per_roll", indoor_outdoor: "indoor", life_years: 1 }),
  prod({ key: "lam-cast", category: "Laminates", supplier: "inkstone", name: "Cast laminate gloss clear 1370 mm", colour_name: "Clear", ...roll(1370, 50), price_minor: 69000, price_unit: "per_roll", indoor_outdoor: "outdoor", life_years: 7, film_type: "cast" }),
  prod({ key: "lam-matt", category: "Laminates", supplier: "brightfilm", name: "Calendered laminate matt clear 1370 mm", colour_name: "Clear", ...roll(1370, 50), price_minor: 27500, price_unit: "per_roll", indoor_outdoor: "outdoor", life_years: 5, film_type: "calendered" }),
  // Wrap films
  prod({ key: "wrap-print", category: "Wrap films", supplier: "wrapworks", name: "Cast wrap print film with air release 1520 mm", colour_name: "White", ...roll(1520, 25), price_minor: 2650, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 7, needs_laminate_outdoors: true, film_type: "cast" }),
  prod({ key: "wrap-satin-black", category: "Wrap films", supplier: "wrapworks", name: "Colour change wrap satin black 1520 mm", colour_name: "Satin black", ...roll(1520, 25), price_minor: 3100, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 6, film_type: "cast" }),
  prod({ key: "wrap-gloss-white", category: "Wrap films", supplier: "wrapworks", name: "Colour change wrap gloss white 1520 mm", colour_name: "Gloss white", ...roll(1520, 25), price_minor: 2950, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 6, film_type: "cast" }),
  prod({ key: "wrap-lam", category: "Wrap films", supplier: "wrapworks", name: "Wrap laminate gloss 1520 mm", colour_name: "Clear", ...roll(1520, 25), price_minor: 1900, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 7, film_type: "cast" }),
  // Window films
  prod({ key: "win-frost", category: "Window films", supplier: "clearview", name: "Frosted etch window film 1220 mm", colour_name: "Frost", ...roll(1220, 45.7), price_minor: 1450, price_unit: "per_lm", indoor_outdoor: "both", life_years: 7 }),
  prod({ key: "win-oneway", category: "Window films", supplier: "clearview", name: "One-way vision perforated film 1370 mm", colour_name: "White/black", ...roll(1370, 50), price_minor: 1980, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 3, needs_laminate_outdoors: true }),
  prod({ key: "win-tint", category: "Window films", supplier: "clearview", name: "Solar tint 35% 1520 mm", colour_name: "Smoke", ...roll(1520, 30), price_minor: 2200, price_unit: "per_lm", indoor_outdoor: "both", life_years: 10 }),
  // Application tape
  prod({ key: "tape-paper", category: "Application tape", supplier: "tapetown", name: "Paper application tape medium tack 1220 mm", ...roll(1220, 91.4), price_minor: 12900, price_unit: "per_roll" }),
  prod({ key: "tape-clear", category: "Application tape", supplier: "tapetown", name: "Clear application tape medium tack 1220 mm", ...roll(1220, 91.4), price_minor: 16500, price_unit: "per_roll" }),
  // Magnetic
  prod({ key: "mag-white", category: "Magnetic sheet", supplier: "magnamedia", name: "Vehicle magnet 0.8 mm white 610 mm", colour_name: "White", ...roll(610, 15), price_minor: 2400, price_unit: "per_lm", indoor_outdoor: "outdoor", life_years: 3 }),
  // ACM
  prod({ key: "acm-white-2440", category: "ACM", supplier: "panelpro", name: "ACM 3 mm white/white 2440 x 1220", colour_name: "White", ...sheet(2440, 1220), price_minor: 8900, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 15 }),
  prod({ key: "acm-white-3050", category: "ACM", supplier: "panelpro", name: "ACM 3 mm white/white 3050 x 1500", colour_name: "White", ...sheet(3050, 1500), price_minor: 13900, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 15 }),
  prod({ key: "acm-black", category: "ACM", supplier: "pixelpanel", name: "ACM 3 mm black/black 2440 x 1220", colour_name: "Black", ...sheet(2440, 1220), price_minor: 9600, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 15 }),
  prod({ key: "acm-brushed", category: "ACM", supplier: "pixelpanel", name: "ACM 3 mm brushed silver 2440 x 1220", colour_name: "Brushed silver", ...sheet(2440, 1220), price_minor: 12400, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 15 }),
  // Acrylic and polycarbonate
  prod({ key: "acr-clear", category: "Acrylic", supplier: "acrylicart", name: "Acrylic clear 3 mm 2440 x 1220", colour_name: "Clear", ...sheet(2440, 1220), price_minor: 14500, price_unit: "per_sheet", indoor_outdoor: "both", life_years: 10 }),
  prod({ key: "acr-opal", category: "Acrylic", supplier: "acrylicart", name: "Acrylic opal 4.5 mm 2440 x 1220", colour_name: "Opal", ...sheet(2440, 1220), price_minor: 19800, price_unit: "per_sheet", indoor_outdoor: "both", life_years: 10 }),
  prod({ key: "acr-black", category: "Acrylic", supplier: "acrylicart", name: "Acrylic gloss black 6 mm 2440 x 1220", colour_name: "Black", ...sheet(2440, 1220), price_minor: 26500, price_unit: "per_sheet", indoor_outdoor: "indoor", life_years: 10 }),
  prod({ key: "poly-clear", category: "Polycarbonate", supplier: "sunshine", name: "Polycarbonate clear 3 mm 2440 x 1220", colour_name: "Clear", ...sheet(2440, 1220), price_minor: 17900, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 10 }),
  // Boards
  prod({ key: "corflute", category: "Corflute", supplier: "metroboard", name: "Corflute 5 mm white 2440 x 1220", colour_name: "White", ...sheet(2440, 1220), price_minor: 2900, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 2 }),
  prod({ key: "corflute-small", category: "Corflute", supplier: "metroboard", name: "Corflute 3 mm white 1200 x 900", colour_name: "White", ...sheet(1200, 900), price_minor: 1100, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 1 }),
  prod({ key: "pvc-3", category: "PVC foam board", supplier: "sunshine", name: "Foamed PVC 3 mm white 2440 x 1220", colour_name: "White", ...sheet(2440, 1220), price_minor: 3900, price_unit: "per_sheet", indoor_outdoor: "indoor", life_years: 5 }),
  prod({ key: "pvc-10", category: "PVC foam board", supplier: "metroboard", name: "Foamed PVC 10 mm white 2440 x 1220", colour_name: "White", ...sheet(2440, 1220), price_minor: 9900, price_unit: "per_sheet", indoor_outdoor: "indoor", life_years: 5 }),
  // Aluminium
  prod({ key: "alu-sheet", category: "Solid aluminium", supplier: "alutrade", name: "Aluminium sheet 2 mm 5005 2400 x 1200", colour_name: "Mill", ...sheet(2400, 1200), price_minor: 18900, price_unit: "per_sheet", indoor_outdoor: "outdoor", life_years: 20 }),
  prod({ key: "alu-angle", category: "Aluminium lengths", supplier: "alutrade", name: "Aluminium angle 25 x 25 x 3 mm 6.5 m", length_mm: 6500, price_minor: 3850, price_unit: "per_length" }),
  prod({ key: "alu-square", category: "Aluminium lengths", supplier: "steelfix", name: "Aluminium square tube 50 x 50 x 3 mm 6.5 m", length_mm: 6500, price_minor: 8900, price_unit: "per_length" }),
  prod({ key: "alu-post", category: "Aluminium lengths", supplier: "steelfix", name: "Galvanised sign post 65 mm round 3 m", length_mm: 3000, price_minor: 7400, price_unit: "per_length" }),
  // LED
  prod({ key: "led-module", category: "LED lighting", supplier: "glowline", name: "LED module 3-chip white 1.2 W (each)", price_minor: 260, price_unit: "per_unit", indoor_outdoor: "both", life_years: 5 }),
  prod({ key: "led-driver", category: "LED lighting", supplier: "glowline", name: "LED driver 12 V 150 W waterproof", price_minor: 6900, price_unit: "per_unit", indoor_outdoor: "outdoor", life_years: 5 }),
  // Fixings
  prod({ key: "fix-rivets", category: "Fixings and tapes", supplier: "fixit", name: "Aluminium pop rivets 4.8 mm (box of 500)", price_minor: 3200, price_unit: "per_unit" }),
  prod({ key: "fix-screws", category: "Fixings and tapes", supplier: "fixit", name: "Self-drilling screws 10g x 16 mm (box of 1000)", price_minor: 4500, price_unit: "per_unit" }),
  prod({ key: "fix-vhb", category: "Fixings and tapes", supplier: "tapetown", name: "Double-sided foam tape 19 mm x 33 m", price_minor: 2800, price_unit: "per_unit" }),
  prod({ key: "fix-standoffs", category: "Fixings and tapes", supplier: "fixit", name: "Stainless stand-offs 19 x 25 mm (pack of 4)", price_minor: 3600, price_unit: "per_unit" }),
];

const C = (key: string, name: string, contact: string, phone: string, billing: string, sites: string[]): DemoCustomer => ({
  key,
  name,
  contact_name: contact,
  email: `${contact.split(" ")[0].toLowerCase()}@${key}.example`,
  phone,
  billing_address: billing,
  sites,
});

const CUSTOMERS: DemoCustomer[] = [
  C("redgumcafe", "Red Gum Café", "Priya Nair", "0400 111 201", "14 Given Tce, Paddington QLD 4064", ["14 Given Tce, Paddington QLD 4064"]),
  C("northsideplumbing", "Northside Plumbing", "Dave Kowalski", "0400 111 202", "PO Box 220, Chermside QLD 4032", ["Workshop, 7 Hamilton Pl, Bowen Hills QLD 4006"]),
  C("brightsmiles", "Bright Smiles Dental", "Dr Hannah Lee", "0400 111 203", "Suite 3, 101 Logan Rd, Woolloongabba QLD 4102", ["Suite 3, 101 Logan Rd, Woolloongabba QLD 4102"]),
  C("peakfitness", "Peak Fitness Gym", "Marcus Webb", "0400 111 204", "55 Sandgate Rd, Albion QLD 4010", ["55 Sandgate Rd, Albion QLD 4010", "2/18 Gympie Rd, Kedron QLD 4031"]),
  C("riversideschool", "Riverside State School", "Mrs Joanne Patel", "07 3200 1205", "1 School Rd, Fig Tree Pocket QLD 4069", ["1 School Rd, Fig Tree Pocket QLD 4069"]),
  C("harbourrealty", "Harbour Realty", "Simone Tran", "0400 111 206", "88 Bay Tce, Wynnum QLD 4178", ["88 Bay Tce, Wynnum QLD 4178"]),
  C("bluegumbuilders", "Bluegum Builders", "Steve Morgan", "0400 111 207", "PO Box 15, Samford QLD 4520", ["Lot 12 Ridge Rd building site, Samford QLD 4520"]),
  C("sunnysidevet", "Sunnyside Vet Clinic", "Dr Aaron Fitz", "0400 111 208", "230 Old Northern Rd, Everton Park QLD 4053", ["230 Old Northern Rd, Everton Park QLD 4053"]),
  C("cornerbakery", "The Corner Bakery", "Lucia Romano", "0400 111 209", "3 Racecourse Rd, Ascot QLD 4007", ["3 Racecourse Rd, Ascot QLD 4007"]),
  C("metrolawn", "Metro Lawn & Garden", "Ben Hughes", "0400 111 210", "17 Kingston Rd, Underwood QLD 4119", []),
  C("summitphysio", "Summit Physio", "Grace O'Brien", "0400 111 211", "Level 1, 40 Station Rd, Indooroopilly QLD 4068", ["Level 1, 40 Station Rd, Indooroopilly QLD 4068"]),
  C("golden-dragon", "Golden Dragon Restaurant", "Kevin Zhou", "0400 111 212", "120 Wickham St, Fortitude Valley QLD 4006", ["120 Wickham St, Fortitude Valley QLD 4006"]),
  C("coastelectrical", "Coast Electrical Services", "Tom Baxter", "0400 111 213", "PO Box 88, Redcliffe QLD 4020", []),
  C("lotusday-spa", "Lotus Day Spa", "Mia Sanders", "0400 111 214", "9 Park Rd, Milton QLD 4064", ["9 Park Rd, Milton QLD 4064"]),
  C("ironbarkbrewing", "Ironbark Brewing Co", "Jack Riley", "0400 111 215", "6 Ross St, Newstead QLD 4006", ["6 Ross St, Newstead QLD 4006"]),
  C("greenleafgrocer", "Greenleaf Grocer", "Sara Haddad", "0400 111 216", "Shop 4, 62 Beckett Rd, McDowall QLD 4053", ["Shop 4, 62 Beckett Rd, McDowall QLD 4053"]),
  C("bridgewateraccounting", "Bridgewater Accounting", "Oliver Grant", "0400 111 217", "Level 5, 300 Adelaide St, Brisbane City QLD 4000", ["Level 5, 300 Adelaide St, Brisbane City QLD 4000"]),
  C("swiftcouriers", "Swift Couriers", "Nadia Petrov", "0400 111 218", "22 Distribution Ct, Larapinta QLD 4110", []),
  C("littlesprouts", "Little Sprouts Childcare", "Emma Clarke", "0400 111 219", "45 Moggill Rd, Kenmore QLD 4069", ["45 Moggill Rd, Kenmore QLD 4069"]),
  C("ozautocare", "Oz Auto Care", "Ray Dimitriou", "0400 111 220", "101 Ipswich Rd, Annerley QLD 4103", ["101 Ipswich Rd, Annerley QLD 4103"]),
  C("bayviewchurch", "Bayview Community Church", "Pastor Ruth Allen", "0400 111 221", "12 Main Rd, Wellington Point QLD 4160", ["12 Main Rd, Wellington Point QLD 4160"]),
  C("hilltopwinery", "Hilltop Winery", "Claire Dubois", "0400 111 222", "450 Mount Cotton Rd, Mount Cotton QLD 4165", ["450 Mount Cotton Rd, Mount Cotton QLD 4165"]),
];

/** A quote line. `vinyl` is cut lettering on top of the panel: which vinyl, and m² for the whole line. */
const L = (sign_type: string, w: number, h: number, qty: number, product: string, material: string, labour_hours: number, vinyl?: [product: string, m2: number]): DemoQuoteLine => ({
  sign_type,
  width_mm: w,
  height_mm: h,
  qty,
  product,
  material_name: material,
  vinyl_m2: vinyl?.[1] ?? 0,
  vinyl_product: vinyl?.[0] ?? null,
  labour_hours,
});

/** "2026-12-20" for a day this many days from `today` (in Brisbane). */
function dayFrom(today: Date, days: number): string {
  const brisbane = new Date(today.getTime() + 10 * 3600_000);
  brisbane.setUTCHours(0, 0, 0, 0);
  brisbane.setUTCDate(brisbane.getUTCDate() + days);
  return brisbane.toISOString().slice(0, 10);
}

type JobSeed = Partial<DemoJob> & Pick<DemoJob, "customer" | "title" | "status"> & { due?: number; install?: number; deposit?: [days: number, cents: number] };

function buildJobs(today: Date): DemoJob[] {
  const seeds: JobSeed[] = [
    // Enquiries
    { customer: "golden-dragon", site: 0, title: "Illuminated lightbox over front door", status: "enquiry", due: 30, is_outdoor: true, notes: "Wants a quote for LED lightbox, 3000 x 900. Measure on site first." },
    { customer: "littlesprouts", site: 0, title: "Fence banners for enrolment drive", status: "enquiry", due: 21, is_outdoor: true },
    { customer: "swiftcouriers", site: null, title: "Fleet of 3 vans: logo and phone decals", status: "enquiry", due: 35, job_type: "vehicle", vehicle_make_model: "Toyota HiAce 2023 (x3)", vehicle_colour: "White", vehicle_rego: "Fleet", wrap_coverage: "decals" },
    { customer: "hilltopwinery", site: 0, title: "Cellar door entrance sign", status: "enquiry", due: 40, is_outdoor: true, notes: "Rustic look. Ask about routed aluminium vs ACM." },
    { customer: "summitphysio", site: 0, title: "Reception wall logo", status: "enquiry", due: 18 },
    // Quoted
    { customer: "peakfitness", site: 1, title: "New Kedron gym: shopfront fascia", status: "quoted", due: 25, is_outdoor: true, quote: [L("Fascia panels (3 joined)", 2000, 900, 3, "acm-black", "ACM 3 mm black/black", 8, ["v-cal-yellow", 1.8])] },
    { customer: "bridgewateraccounting", site: 0, title: "Office door and glass manifestation", status: "quoted", due: 14, quote: [L("Glass door frost with logo", 900, 2000, 2, "win-frost", "Frosted etch film", 2.5), L("Glass safety band", 3000, 100, 3, "win-frost", "Frosted etch film", 1)] },
    { customer: "metrolawn", site: null, title: "Ute signage: doors and tailgate", status: "quoted", due: 20, job_type: "vehicle", vehicle_make_model: "Ford Ranger XL 2022", vehicle_colour: "White", vehicle_rego: "123 ABC", wrap_coverage: "decals", quote: [L("Door decals", 1200, 500, 2, "wrap-print", "Cast wrap print film", 1.5), L("Tailgate decal", 1500, 350, 1, "wrap-print", "Cast wrap print film", 0.75)] },
    { customer: "bayviewchurch", site: 0, title: "Corflute event signs for Christmas carols", status: "quoted", due: 8, is_outdoor: true, quote: [L("Printed corflute sign", 900, 600, 20, "corflute", "Corflute 5 mm white", 3)] },
    { customer: "sunnysidevet", site: 0, title: "Window graphics refresh", status: "quoted", due: 22, is_outdoor: true, quote: [L("One-way vision window print", 2400, 1800, 2, "win-oneway", "One-way vision film", 3)] },
    // Proofing
    { customer: "redgumcafe", site: 0, title: "A-frame menu board and window decals", status: "proofing", due: 12, is_outdoor: true, notes: "Customer wants dark green to match the awning.", quote: [L("A-frame insert", 600, 900, 2, "acm-white-2440", "ACM 3 mm white", 1.5, ["v-cast-black", 0.4]), L("Window opening hours decal", 500, 400, 1, "v-cast-white", "Cast cut vinyl white", 0.5)] },
    { customer: "harbourrealty", site: 0, title: "Agent car magnets (4 sets)", status: "proofing", due: 10, job_type: "vehicle", vehicle_make_model: "Mixed agent cars", vehicle_colour: "Various", vehicle_rego: "n/a", wrap_coverage: "decals", quote: [L("Door magnet", 600, 300, 8, "mag-white", "Vehicle magnet 0.8 mm", 2)] },
    { customer: "ironbarkbrewing", site: 0, title: "Taproom feature wall and bar signs", status: "proofing", due: 28, quote: [L("Feature wall print", 5000, 2400, 1, "pm-cast", "Cast print vinyl gloss", 6), L("Acrylic bar sign", 1200, 400, 2, "acr-black", "Acrylic gloss black 6 mm", 2.5)] },
    { customer: "lotusday-spa", site: 0, title: "Stand-off acrylic logo for reception", status: "proofing", due: 16, quote: [L("Acrylic logo panel on stand-offs", 1200, 600, 1, "acr-clear", "Acrylic clear 3 mm", 3)] },
    { customer: "coastelectrical", site: null, title: "Half wrap on new service van", status: "proofing", due: 24, job_type: "vehicle", vehicle_make_model: "Renault Trafic 2024", vehicle_colour: "White", vehicle_rego: "456 DEF", wrap_coverage: "half", quote: [L("Half wrap print and laminate", 4800, 1400, 1, "wrap-print", "Cast wrap print film", 10)] },
    // Approved
    { customer: "northsideplumbing", site: 0, title: "Workshop entry sign and safety signs", status: "approved", due: 15, install: 9, is_outdoor: true, deposit: [-3, 45000], quote: [L("Workshop sign", 2400, 1200, 1, "acm-white-2440", "ACM 3 mm white", 3, ["v-cast-blue", 1.2]), L("Safety signs", 450, 300, 6, "pvc-3", "Foamed PVC 3 mm", 1.5, ["v-cast-red", 0.3])] },
    { customer: "greenleafgrocer", site: 0, title: "Shopfront window and A-frame", status: "approved", due: 11, deposit: [-2, 30000], is_outdoor: true, quote: [L("Window vinyl lettering", 2000, 600, 2, "v-cast-white", "Cast cut vinyl white", 2), L("A-frame insert", 600, 900, 2, "corflute", "Corflute 5 mm", 1)] },
    { customer: "ozautocare", site: 0, title: "Pylon sign panels (both sides)", status: "approved", due: 20, install: 14, is_outdoor: true, quote: [L("Pylon panel", 1400, 2400, 2, "acm-white-3050", "ACM 3 mm white 3050 x 1500", 5), L("Printed graphics", 1350, 2400, 2, "pm-cast", "Cast print vinyl", 2)] },
    { customer: "brightsmiles", site: 0, title: "Wayfinding signs inside the clinic", status: "approved", due: 13, deposit: [-5, 25000], quote: [L("Door and room signs", 300, 150, 12, "acr-opal", "Acrylic opal 4.5 mm", 3)] },
    // In production
    { customer: "peakfitness", site: 0, title: "Albion gym window wrap", status: "in_production", due: 5, install: 3, is_outdoor: true, deposit: [-10, 60000], quote: [L("Window wrap one-way vision", 6000, 2200, 1, "win-oneway", "One-way vision film", 5)] },
    { customer: "cornerbakery", site: 0, title: "Fascia sign replacement", status: "in_production", due: 4, install: 2, is_outdoor: true, deposit: [-8, 52000], quote: [L("Fascia panels (2 joined)", 2100, 800, 2, "acm-white-3050", "ACM 3 mm white", 4), L("Printed logo", 4200, 800, 1, "pm-cast", "Cast print vinyl", 1.5)] },
    { customer: "bluegumbuilders", site: 0, title: "Site hoarding banners", status: "in_production", due: 6, install: 5, is_outdoor: true, quote: [L("Mesh banner with eyelets", 5000, 1800, 4, "pm-banner", "PVC banner 440 gsm", 4)] },
    { customer: "swiftcouriers", site: null, title: "Full wrap on courier van", status: "in_production", due: 7, install: 6, job_type: "vehicle", vehicle_make_model: "Ford Transit Custom 2024", vehicle_colour: "White", vehicle_rego: "789 GHI", wrap_coverage: "full", deposit: [-6, 120000], quote: [L("Full wrap print", 5000, 2000, 2, "wrap-print", "Cast wrap print film", 16), L("Wrap laminate", 5000, 2000, 2, "wrap-lam", "Wrap laminate gloss", 0)] },
    { customer: "riversideschool", site: 0, title: "Hall honour boards", status: "in_production", due: 9, install: 8, quote: [L("Honour board panel", 1200, 1800, 3, "acr-black", "Acrylic gloss black 6 mm", 6, ["v-cast-white", 1.5])] },
    // Installed (ready to invoice)
    { customer: "summitphysio", site: 0, title: "Window opening hours and logo", status: "installed", due: -2, install: -2, deposit: [-14, 20000], quote: [L("Window vinyl", 1000, 800, 1, "v-cast-white", "Cast cut vinyl white", 1.5)] },
    { customer: "ironbarkbrewing", site: 0, title: "Delivery ute decals", status: "installed", due: -4, install: -4, job_type: "vehicle", vehicle_make_model: "Isuzu D-Max 2021", vehicle_colour: "Black", vehicle_rego: "321 JKL", wrap_coverage: "decals", quote: [L("Door and bonnet decals", 1200, 600, 3, "v-cast-white", "Cast cut vinyl white", 2)] },
    { customer: "redgumcafe", site: 0, title: "Christmas window display", status: "installed", due: -1, install: -1, quote: [L("Window snowflakes and greeting", 2400, 1500, 1, "v-cal-white", "Calendered cut vinyl white", 2)] },
    // Invoiced
    { customer: "harbourrealty", site: 0, title: "Office window signs", status: "invoiced", due: -20, install: -21, deposit: [-30, 35000], quote: [L("Printed window panels", 1500, 2000, 3, "pm-cal", "Calendered print vinyl", 4)] },
    { customer: "metrolawn", site: null, title: "Trailer signs (both sides)", status: "invoiced", due: -12, install: -13, quote: [L("Trailer side sign", 1800, 600, 2, "acm-white-2440", "ACM 3 mm white", 1.5, ["v-cast-black", 0.6])] },
    // Cancelled
    { customer: "golden-dragon", site: 0, title: "Menu lightbox (old enquiry)", status: "cancelled", notes: "Customer went with their landlord's sign company." },
  ];

  return seeds.map((s) => ({
    customer: s.customer,
    site: s.site ?? null,
    title: s.title,
    status: s.status,
    due_date: typeof s.due === "number" ? dayFrom(today, s.due) : null,
    notes: s.notes ?? null,
    is_outdoor: s.is_outdoor ?? false,
    job_type: s.job_type ?? "sign",
    vehicle_make_model: s.vehicle_make_model ?? null,
    vehicle_colour: s.vehicle_colour ?? null,
    vehicle_rego: s.vehicle_rego ?? null,
    wrap_coverage: s.wrap_coverage ?? null,
    install_date: typeof s.install === "number" ? dayFrom(today, s.install) : null,
    deposit_paid_at: s.deposit ? `${dayFrom(today, s.deposit[0])}T10:00:00+10:00` : null,
    deposit_paid_amount: s.deposit ? s.deposit[1] : null,
    quote: s.quote ?? [],
  }));
}

const ORDER_UNIT: Record<PriceUnit, string> = { per_lm: "lm", per_roll: "roll", per_sheet: "sheet", per_length: "length", per_unit: "each" };

function order(supplier: string, notes: string, lines: [product: string, qty: number][]): DemoOrder {
  return {
    supplier,
    notes,
    lines: lines.map(([key, qty]) => {
      const p = PRODUCTS.find((x) => x.key === key)!;
      return { product: key, qty, unit: ORDER_UNIT[p.price_unit], unit_price_minor: p.price_minor, line_total_minor: Math.round(qty * p.price_minor) };
    }),
  };
}

export function demoData(today: Date): DemoData {
  return {
    shop: { name: "Demo Signs Co", address: "1 Sample St, Brisbane QLD 4000", labour_rate_minor: 9500, markup_pct: 35, deposit_percent: 50 },
    suppliers: SUPPLIERS,
    products: PRODUCTS,
    customers: CUSTOMERS,
    jobs: buildJobs(today),
    orders: [
      order("panelpro", "For the bakery fascia and the plumbing workshop sign.", [["acm-white-3050", 2], ["acm-white-2440", 1]]),
      order("wrapworks", "Courier van full wrap.", [["wrap-print", 12], ["wrap-lam", 12]]),
      order("acrylicart", "School honour boards.", [["acr-black", 3]]),
    ],
  };
}
