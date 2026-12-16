import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandStyle } from "@/components/brand-style";
import { hashToken, looksLikeToken } from "@/lib/approval/token";
import { quoteSnapshotSchema } from "@/lib/quotes/snapshot";
import { createAdminClient } from "@/lib/supabase/admin";
import { QuoteView } from "./quote-view";

export const metadata: Metadata = {
  title: "Your quote",
  robots: { index: false, follow: false },
  // Keep the private link out of other sites' logs.
  referrer: "no-referrer",
};

type PageData = {
  state: "active" | "accepted" | "declined" | "expired" | "revoked" | "not_found";
  expires_at?: string;
  shop?: { name: string; logo_path: string | null; address: string | null };
  quote?: { snapshot: unknown; answered_name: string | null; answered_at: string | null };
};

export default function QuotePage({ params }: PageProps<"/q/[token]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
      <Suspense fallback={<p className="text-muted">Loading your quote…</p>}>
        <Quote params={params} />
      </Suspense>
    </main>
  );
}

async function Quote({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!looksLikeToken(token)) return <Problem state="not_found" />;

  const admin = createAdminClient();
  const hash = hashToken(token);
  const { data, error } = await admin.rpc("quote_page", { p_token_hash: hash });
  if (error) throw new Error("The quote couldn't be loaded.");
  const page = data as unknown as PageData;
  if (page.state === "expired" || page.state === "revoked" || page.state === "not_found") return <Problem state={page.state} shopName={page.shop?.name} />;
  const snapshot = quoteSnapshotSchema.safeParse(page.quote?.snapshot);
  if (!snapshot.success || !page.shop) return <Problem state="not_found" />;
  const [logo, { data: link }] = await Promise.all([
    page.shop.logo_path ? admin.storage.from("shop-assets").createSignedUrl(page.shop.logo_path, 60 * 60).then((r) => r.data?.signedUrl ?? null) : null,
    admin.from("quote_links").select("shop:shops(brand_color, highlight_color)").eq("token_hash", hash).maybeSingle(),
  ]);
  const colours = link?.shop ?? null;
  return (
    <>
      <BrandStyle main={colours?.brand_color} highlight={colours?.highlight_color} />
      <QuoteView
        token={token}
        logo={logo}
        quote={snapshot.data}
        state={page.state}
        answer={page.quote?.answered_name && page.quote.answered_at ? { name: page.quote.answered_name, at: page.quote.answered_at } : null}
        expiresAt={page.expires_at ?? null}
        brand={colours?.brand_color ?? null}
      />
    </>
  );
}

function Problem({ state, shopName }: { state: "expired" | "revoked" | "not_found"; shopName?: string }) {
  const who = shopName ?? "the sign shop";
  const text =
    state === "expired"
      ? `This link has expired. Ask ${who} to send you a new one.`
      : state === "revoked"
        ? `${shopName ?? "The sign shop"} has changed or turned off this quote. Ask them for the new link.`
        : "This link isn't valid. Check you copied the whole link, or ask the sign shop to send it again.";
  return (
    <div role="alert" className="card flex flex-col gap-2">
      <h1 className="font-heading text-2xl font-bold">
        {state === "expired" ? "Link expired" : state === "revoked" ? "Quote changed" : "Link not found"}
      </h1>
      <p>{text}</p>
    </div>
  );
}
