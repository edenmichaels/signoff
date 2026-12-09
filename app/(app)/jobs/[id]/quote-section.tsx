import type { Units } from "@/lib/calc/units";
import { can, type Role } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { QuoteLines, type QuoteLine } from "./quote-lines";

export async function QuoteSection({ jobId, role, units }: { jobId: string; role: Role; units: Units }) {
  if (!can.manageQuotes(role)) return null;
  const supabase = await createClient();
  const { data: quote } = await supabase
    .from("quotes")
    .select("id, quote_lines(id, sign_type, width_mm, height_mm, qty, material_name, vinyl_m2, labour_hours, position)")
    .eq("job_id", jobId)
    .maybeSingle();
  const lines: QuoteLine[] = (quote?.quote_lines ?? [])
    .sort((a, b) => a.position - b.position)
    .map((l) => ({
      id: l.id,
      sign_type: l.sign_type,
      width_mm: Number(l.width_mm),
      height_mm: Number(l.height_mm),
      qty: l.qty,
      material_name: l.material_name,
      vinyl_m2: Number(l.vinyl_m2),
      labour_hours: Number(l.labour_hours),
    }));

  return (
    <section aria-labelledby="quote-h" className="flex flex-col gap-3">
      <h2 id="quote-h" className="font-heading text-xl font-bold">
        Quote
      </h2>
      <QuoteLines jobId={jobId} units={units} lines={lines} />
    </section>
  );
}
