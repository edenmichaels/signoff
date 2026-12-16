import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { emailConfigured } from "@/lib/email/send";
import { isWrapCoverage, WRAP_COVERAGE_LABELS } from "@/lib/jobs/job-type";
import { initialsFrom } from "@/lib/proofs/title-block";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { ProofBuilder } from "./proof-builder";
import type { BuilderData } from "./types";

export const metadata: Metadata = { title: "Proof" };

const HOUR = 60 * 60;

export default async function ProofPage({ params }: PageProps<"/jobs/[id]/proofs/[proofId]">) {
  const { id, proofId } = await params;
  const { active, email } = await requireShop();
  const supabase = await createClient();

  const [{ data: proof }, { data: job }, { data: revisions }, { data: links }, { data: products }] = await Promise.all([
    supabase
      .from("proofs")
      .select("*, sign_items(*, sign_item_materials(*))")
      .eq("id", proofId)
      .eq("job_id", id)
      .maybeSingle(),
    supabase
      .from("jobs")
      .select(
        "id, job_number, title, job_type, vehicle_make_model, vehicle_colour, vehicle_rego, wrap_coverage, customer:customers(name, email, contact_name, phone), site:sites(address)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("proofs").select("revision").eq("job_id", id),
    supabase
      .from("approval_links")
      .select("id, created_at, expires_at, revoked, emailed_to")
      .eq("proof_id", proofId)
      .order("created_at", { ascending: false }),
    can.editProofs(active.role)
      ? supabase
          .from("products")
          .select("id, name, colour_code, category:material_categories(name, sort)")
          .eq("shop_id", active.shop.id)
          .eq("active", true)
          .order("name")
      : Promise.resolve({ data: [] as never[] }),
  ]);
  if (!proof || !job) notFound();

  const sign = async (bucket: string, path: string | null) => {
    if (!path) return null;
    const { data } = await supabase.storage.from(bucket).createSignedUrl(path, HOUR);
    return data?.signedUrl ?? null;
  };
  const isImage = proof.artwork_kind === "png" || proof.artwork_kind === "jpg";
  const [artwork, preview, mockupPhoto, logo, pdf] = await Promise.all([
    sign("artwork", proof.artwork_path),
    sign("artwork", isImage ? proof.artwork_path : proof.preview_path),
    sign("artwork", proof.mockup_photo_path),
    sign("shop-assets", active.shop.logo_path),
    sign("artwork", proof.pdf_path),
  ]);

  const letters = (revisions ?? []).map((r) => r.revision);
  const latestRevision = letters.sort((a, b) => a.length - b.length || a.localeCompare(b)).at(-1) ?? proof.revision;

  const data: BuilderData = {
    shop: {
      id: active.shop.id,
      name: active.shop.name,
      address: active.shop.address,
      units: active.shop.units,
      disclaimer: active.shop.proof_disclaimer,
      brandColor: active.shop.brand_color,
    },
    job: {
      id: job.id,
      type: job.job_type === "vehicle" ? "vehicle" : "sign",
      vehicle:
        job.job_type === "vehicle"
          ? {
              makeModel: job.vehicle_make_model,
              colour: job.vehicle_colour,
              rego: job.vehicle_rego,
              coverage: isWrapCoverage(job.wrap_coverage) ? WRAP_COVERAGE_LABELS[job.wrap_coverage] : null,
            }
          : null,
      number: job.job_number,
      title: job.title,
      customer: job.customer?.name ?? "",
      customerContact: job.customer?.contact_name ?? null,
      customerPhone: job.customer?.phone ?? null,
      site: job.site?.address ?? null,
    },
    proof: {
      id: proof.id,
      revision: proof.revision,
      status: proof.status,
      locked: proof.locked,
      createdAt: proof.created_at,
      artworkKind: proof.artwork_kind,
      artworkName: proof.artwork_name,
      pxWidth: proof.artwork_px_width,
      pxHeight: proof.artwork_px_height,
      widthMm: proof.artwork_width_mm === null ? null : Number(proof.artwork_width_mm),
      heightMm: proof.artwork_height_mm === null ? null : Number(proof.artwork_height_mm),
      placement: (proof.mockup_placement as BuilderData["proof"]["placement"]) ?? null,
    },
    urls: {
      artwork,
      preview,
      mockupPhoto,
      logo,
      logoKind: active.shop.logo_path?.toLowerCase().endsWith(".png") ? "png" : active.shop.logo_path ? "jpg" : null,
      pdf,
    },
    items: [...proof.sign_items]
      .sort((a, b) => a.sort - b.sort)
      .map((i) => ({
        id: i.id,
        name: i.name,
        width_mm: Number(i.width_mm),
        height_mm: Number(i.height_mm),
        qty: i.qty,
        fixing: i.fixing,
        notes: i.notes,
        materials: [...i.sign_item_materials]
          .sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at))
          .map((m) => ({
            id: m.id,
            product_id: m.product_id,
            material_name: m.material_name,
            coverage: m.coverage,
            coverage_pct: m.coverage_pct === null ? null : Number(m.coverage_pct),
            colour_code: m.colour_code,
          })),
      })),
    products: [...(products ?? [])]
      .sort((a, b) => (a.category?.sort ?? 0) - (b.category?.sort ?? 0) || a.name.localeCompare(b.name))
      .map((p) => ({ id: p.id, name: p.colour_code ? `${p.name} (${p.colour_code})` : p.name, category: p.category?.name ?? "" })),
    preparedBy: initialsFrom(email),
    latestRevision,
    canEdit: can.editProofs(active.role) && proof.status === "draft",
    canSend: can.editProofs(active.role),
    customerEmail: job.customer?.email ?? null,
    emailReady: emailConfigured(),
    links: (links ?? []).map((l) => ({
      id: l.id,
      createdAt: l.created_at,
      expiresAt: l.expires_at,
      revoked: l.revoked,
      emailedTo: l.emailed_to,
    })),
  };

  return (
    <main className="page max-w-6xl">
      <Link href={`/jobs/${id}`} className="link self-start">
        ← {job.job_number} {job.title}
      </Link>
      <ProofBuilder data={data} />
    </main>
  );
}
