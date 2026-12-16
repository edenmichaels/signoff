import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { HelpTip, HintBar } from "@/components/help";
import { ThemeChoicePicker } from "@/components/theme-choice";
import { requireShop } from "@/lib/data/session";
import { ROLES, ROLE_LABELS, can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { cancelInvite, changeRole, removeMember } from "./actions";
import { ColoursForm } from "./colours-form";
import { DemoShopForms, MakeDemoForm } from "./demo-forms";
import { LogoForm } from "./logo-form";
import { CategoryWasteForm, InviteForm, RoleHelp, ShopSettingsForm } from "./settings-forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireShop();
  const { active } = user;
  if (!can.manageShop(active.role)) redirect("/jobs");
  const supabase = await createClient();
  const [{ data: members }, { data: invites }, { data: categories }] = await Promise.all([
    supabase.from("shop_members").select("id, user_id, email, role").eq("shop_id", active.shop.id).order("created_at"),
    supabase
      .from("shop_invites")
      .select("id, email, role")
      .eq("shop_id", active.shop.id)
      .is("accepted_at", null)
      .order("created_at"),
    supabase
      .from("material_categories")
      .select("id, name, sold_by, default_waste_pct")
      .eq("shop_id", active.shop.id)
      .order("sort"),
  ]);
  const logoUrl = active.shop.logo_path
    ? (await supabase.storage.from("shop-assets").createSignedUrl(active.shop.logo_path, 3600)).data?.signedUrl ?? null
    : null;

  return (
    <main className="page">
      <h1 className="page-title">Settings</h1>
      <HintBar id="settings" next="Fill in your labour rate and markup before your first quote.">
        Your shop details, prices, waste and team. Only owners can see and change Settings.
      </HintBar>

      <section aria-labelledby="shop-h" className="flex flex-col gap-3">
        <h2 id="shop-h" className="font-heading text-xl font-bold">
          Shop
        </h2>
        <p className="text-muted">Prints on quotes and proofs, and sets the rates every new quote uses.</p>
        <ShopSettingsForm shop={active.shop} />
        <LogoForm shopId={active.shop.id} logoUrl={logoUrl} />
      </section>

      <section aria-labelledby="colours-h" className="flex flex-col gap-3">
        <h2 id="colours-h" className="font-heading text-xl font-bold">
          Company colours
        </h2>
        <p className="text-muted">Match SignOff to your company colours. Everyone in your shop sees them, and so do your customers on proofs, quotes and their links.</p>
        <ColoursForm brand={active.shop.brand_color} highlight={active.shop.highlight_color} shopName={active.shop.name} />
      </section>

      <section aria-labelledby="waste-h" className="flex flex-col gap-3">
        <h2 id="waste-h" className="font-heading text-xl font-bold">
          Material waste
        </h2>
        <p className="text-muted">
          Extra added on top of what the signs need, for offcuts and weeding. Used when working out a job&apos;s materials.
        </p>
        <CategoryWasteForm
          categories={(categories ?? []).map((c) => ({ id: c.id, name: c.name, wastePct: Number(c.default_waste_pct) }))}
        />
      </section>

      <section aria-labelledby="team-h" className="flex flex-col gap-3">
        <h2 id="team-h" className="font-heading text-xl font-bold">
          Team
        </h2>
        <p className="text-muted">Who can sign in to your shop. Their role decides what they can see and do.</p>
        <div className="card flex flex-col gap-1 p-0">
          <p className="flex items-center gap-1.5 border-b border-line px-4 py-2 text-sm font-semibold text-muted">
            Role
            <HelpTip essential label="each role">
              <RoleHelp />
            </HelpTip>
          </p>
          <ul className="flex flex-col divide-y divide-line">
            {(members ?? []).map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <span className="min-w-0 flex-1 basis-48 break-words font-semibold">
                  {m.email ?? "Team member"}
                  {m.user_id === user.id ? <span className="font-normal text-muted"> (you)</span> : null}
                </span>
                <form action={changeRole.bind(null, m.id)} className="flex min-w-0 gap-2">
                  <label htmlFor={`role-${m.id}`} className="sr-only">
                    Role for {m.email}
                  </label>
                  <select id={`role-${m.id}`} name="role" defaultValue={m.role} className="field min-w-0">
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn-secondary">
                    Change
                  </button>
                </form>
                {m.user_id !== user.id ? (
                  <form action={removeMember.bind(null, m.id)}>
                    <ConfirmButton className="btn-secondary" message={`Remove ${m.email ?? "this person"} from the team? They'll lose access to this shop straight away.`}>
                      Remove
                    </ConfirmButton>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        </div>

        {invites && invites.length > 0 ? (
          <div className="card flex flex-col gap-2">
            <h3 className="font-semibold">Waiting to sign in</h3>
            <ul className="flex flex-col divide-y divide-line">
              {invites.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {i.email} <span className="text-muted">({ROLE_LABELS[i.role]})</span>
                  </span>
                  <form action={cancelInvite.bind(null, i.id)}>
                    <ConfirmButton className="btn-secondary" message={`Cancel the invite for ${i.email}? They won't be able to join this shop unless you invite them again.`}>
                      Cancel invite
                    </ConfirmButton>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="card flex flex-col gap-3">
          <h3 className="font-semibold">Invite someone</h3>
          <p className="text-sm text-muted">
            They join your shop automatically when they sign in with this email. SignOff doesn&apos;t
            email them, so send them the app&apos;s address yourself.
          </p>
          <InviteForm />
        </div>
      </section>

      <section aria-labelledby="demo-h" className="flex flex-col gap-3">
        <h2 id="demo-h" className="font-heading text-xl font-bold">
          Demo shop
        </h2>
        {active.shop.is_demo ? (
          <>
            <p className="text-muted">
              You&apos;re in the demo shop. Everything here is made up, so click around freely. Switch back to your real shop from the menu under the shop name.
            </p>
            <DemoShopForms />
          </>
        ) : user.memberships.some((m) => m.shop.is_demo) ? (
          <p className="text-muted">You have a demo shop. Open it from the menu under your shop name.</p>
        ) : (
          <>
            <p className="text-muted">
              A separate practice shop full of made-up suppliers, materials, customers and 30 jobs, for showing SignOff to someone or trying things out. Your real shop isn&apos;t touched, and you can delete the demo any time.
            </p>
            <MakeDemoForm />
          </>
        )}
      </section>

      <section aria-labelledby="look-h" className="flex flex-col gap-3">
        <h2 id="look-h" className="font-heading text-xl font-bold">
          This device
        </h2>
        <div className="card">
          <ThemeChoicePicker />
        </div>
      </section>
    </main>
  );
}
