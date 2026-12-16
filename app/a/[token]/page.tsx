import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { BrandStyle } from "@/components/brand-style";
import { clientIp } from "@/lib/approval/client-ip";
import { hashToken, looksLikeToken } from "@/lib/approval/token";
import { isWrapCoverage, WRAP_COVERAGE_LABELS } from "@/lib/jobs/job-type";
import type { MockupPlacement } from "@/lib/proofs/pdf";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApprovalView, type ApprovalData } from "./approval-view";

export const metadata: Metadata = {
  title: "Your sign proof",
  robots: { index: false, follow: false },
  // Keep the private link out of other sites' logs.
  referrer: "no-referrer",
};

const HOUR = 60 * 60;

type PageData = {
  state: "active" | "expired" | "revoked" | "not_found";
  shop?: { id: string; name: string; logo_path: string | null; units: "mm" | "in"; disclaimer: string };
  link?: { id: string; expires_at: string };
  job?: { id: string; job_number: string; title: string; customer: string | null; site: string | null };
  proof?: {
    id: string;
    revision: string;
    status: string;
    width_mm: number | null;
    height_mm: number | null;
    artwork_path: string | null;
    artwork_kind: string | null;
    preview_path: string | null;
    pdf_path: string | null;
    mockup_photo_path: string | null;
    mockup_placement: MockupPlacement | null;
    disclaimer: string | null;
  };
  items?: ApprovalData["items"];
  approval?: { name: string; at: string } | null;
  comments?: ApprovalData["comments"];
};

export default function ApprovalPage({ params }: PageProps<"/a/[token]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <Suspense fallback={<p className="text-muted">Loading your proof…</p>}>
        <Approval params={params} />
      </Suspense>
    </main>
  );
}

async function Approval({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!looksLikeToken(token)) return <Problem state="not_found" />;

  const admin = createAdminClient();
  const hash = hashToken(token);
  const { data, error } = await admin.rpc("approval_page", { p_token_hash: hash });
  if (error) throw new Error("The proof couldn't be loaded.");
  const page = data as unknown as PageData;
  if (page.state !== "active" || !page.proof || !page.job || !page.shop) {
    return <Problem state={page.state} shopName={page.shop?.name} />;
  }

  const h = await headers();
  await admin.rpc("record_proof_view", {
    p_token_hash: hash,
    p_ip: clientIp(h) as string,
    p_user_agent: h.get("user-agent") ?? "",
  });

  const sign = async (bucket: string, path: string | null, download?: string) => {
    if (!path) return null;
    const { data: signed } = await admin.storage.from(bucket).createSignedUrl(path, HOUR, download ? { download } : undefined);
    return signed?.signedUrl ?? null;
  };
  const p = page.proof;
  const isImage = p.artwork_kind === "png" || p.artwork_kind === "jpg";
  const [image, pdf, photo, logo, { data: kind }, { data: pixels }, { data: colours }] = await Promise.all([
    sign("artwork", isImage ? p.artwork_path : p.preview_path),
    sign("artwork", p.pdf_path, `${page.job.job_number} Rev ${p.revision}.pdf`),
    sign("artwork", p.mockup_photo_path),
    sign("shop-assets", page.shop.logo_path),
    // Car or sign, and the file's own shape for a car proof without a real size. Looked up by the ids the link gave.
    admin.from("jobs").select("job_type, vehicle_make_model, vehicle_colour, vehicle_rego, wrap_coverage").eq("id", page.job.id).maybeSingle(),
    admin.from("proofs").select("artwork_px_width, artwork_px_height").eq("id", p.id).maybeSingle(),
    admin.from("shops").select("brand_color, highlight_color").eq("id", page.shop.id).maybeSingle(),
  ]);
  const size = p.width_mm && p.height_mm ? { widthMm: Number(p.width_mm), heightMm: Number(p.height_mm) } : null;
  const aspect = size
    ? size.widthMm / size.heightMm
    : pixels?.artwork_px_width && pixels.artwork_px_height
      ? pixels.artwork_px_width / pixels.artwork_px_height
      : 1;

  const view: ApprovalData = {
    token,
    shop: { name: page.shop.name, logo, units: page.shop.units, disclaimer: p.disclaimer ?? page.shop.disclaimer },
    job: {
      number: page.job.job_number,
      title: page.job.title,
      customer: page.job.customer,
      site: page.job.site,
      vehicle:
        kind?.job_type === "vehicle"
          ? [
              kind.vehicle_make_model,
              kind.vehicle_colour,
              kind.vehicle_rego ? `Rego ${kind.vehicle_rego}` : null,
              isWrapCoverage(kind.wrap_coverage) ? WRAP_COVERAGE_LABELS[kind.wrap_coverage] : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : null,
    },
    proof: {
      revision: p.revision,
      status: p.status,
      size,
      aspect,
      image,
      pdf,
    },
    mockup: photo && p.mockup_placement ? { photo, placement: p.mockup_placement } : null,
    items: page.items ?? [],
    approval: page.approval ?? null,
    comments: page.comments ?? [],
    expiresAt: page.link!.expires_at,
  };
  return (
    <>
      <BrandStyle main={colours?.brand_color} highlight={colours?.highlight_color} />
      <ApprovalView data={view} />
    </>
  );
}

function Problem({ state, shopName }: { state: PageData["state"]; shopName?: string }) {
  const who = shopName ?? "the sign shop";
  const text =
    state === "expired"
      ? `This link has expired. Ask ${who} to send you a new one.`
      : state === "revoked"
        ? `${shopName ?? "The sign shop"} has turned off this link. They may have sent you a newer one.`
        : "This link isn't valid. Check you copied the whole link, or ask the sign shop to send it again.";
  return (
    <div role="alert" className="card flex flex-col gap-2">
      <h1 className="font-heading text-2xl font-bold">
        {state === "expired" ? "Link expired" : state === "revoked" ? "Link turned off" : "Link not found"}
      </h1>
      <p>{text}</p>
    </div>
  );
}
