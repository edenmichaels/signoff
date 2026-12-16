import type { Units } from "@/lib/calc/units";
import type { JobType } from "@/lib/jobs/job-type";
import type { MockupPlacement } from "@/lib/proofs/pdf";
import type { Coverage } from "@/lib/proofs/title-block";

export type BuilderMaterial = {
  id: string;
  product_id: string | null;
  material_name: string;
  coverage: Coverage;
  coverage_pct: number | null;
  colour_code: string | null;
};

export type BuilderItem = {
  id: string;
  name: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  fixing: string | null;
  notes: string | null;
  materials: BuilderMaterial[];
};

export type BuilderData = {
  shop: { id: string; name: string; address: string | null; units: Units; disclaimer: string; brandColor: string | null };
  job: {
    id: string;
    /** Sign or car/vehicle: sets the builder's wording. */
    type: JobType;
    /** Car jobs only: the vehicle, in words, for the proof's heading. */
    vehicle: { makeModel: string | null; colour: string | null; rego: string | null; coverage: string | null } | null;
    number: string;
    title: string;
    customer: string;
    customerContact: string | null;
    customerPhone: string | null;
    site: string | null;
  };
  /** Initials for "Prepared by" on the proof. */
  preparedBy: string;
  proof: {
    id: string;
    revision: string;
    status: string;
    locked: boolean;
    createdAt: string;
    artworkKind: "pdf" | "svg" | "png" | "jpg" | null;
    artworkName: string | null;
    pxWidth: number | null;
    pxHeight: number | null;
    widthMm: number | null;
    heightMm: number | null;
    placement: MockupPlacement | null;
  };
  urls: {
    artwork: string | null;
    preview: string | null;
    mockupPhoto: string | null;
    logo: string | null;
    logoKind: "png" | "jpg" | null;
    pdf: string | null;
  };
  items: BuilderItem[];
  /** The shop's product list, for linking materials so they can be worked out and ordered. */
  products: { id: string; name: string; category: string }[];
  latestRevision: string;
  canEdit: boolean;
  /** Office/designer can send, even after the proof stops being editable. */
  canSend: boolean;
  customerEmail: string | null;
  emailReady: boolean;
  links: { id: string; createdAt: string; expiresAt: string; revoked: boolean; emailedTo: string | null }[];
};
