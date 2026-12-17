"use client";

import { useActionState, useState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import { HelpTip, RequiredLegend } from "@/components/help";
import { PRICE_UNITS, PRICE_UNIT_LABELS } from "@/lib/materials/schema";
import type { Tables } from "@/lib/supabase/database.types";

type Category = { id: string; name: string; group: string; sold_by: "roll" | "sheet" | "length" | "unit" };

const DEFAULT_UNIT: Record<Category["sold_by"], (typeof PRICE_UNITS)[number]> = {
  roll: "per_lm",
  sheet: "per_sheet",
  length: "per_length",
  unit: "per_unit",
};

const num = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(Number(v)));

export function ProductForm({
  action,
  product,
  categories,
  suppliers,
  defaultCategoryId,
  submitLabel,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  product?: Tables<"products">;
  categories: Category[];
  suppliers: { id: string; name: string }[];
  defaultCategoryId?: string | null;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const [categoryId, setCategoryId] = useState(
    state.values?.category_id ?? product?.category_id ?? defaultCategoryId ?? categories[0]?.id ?? "",
  );
  const category = categories.find((c) => c.id === categoryId);
  const soldBy = category?.sold_by ?? "unit";
  const films = category?.group === "films";
  const startUnit = (sold: Category["sold_by"]) => state.values?.price_unit ?? product?.price_unit ?? DEFAULT_UNIT[sold];
  const [priceUnit, setPriceUnit] = useState<string>(() => startUnit(soldBy));
  // Priced per roll needs the roll length, so show the roll fields (and mark length required) whenever it's chosen.
  const perRoll = priceUnit === "per_roll";

  return (
    <form action={formAction} className="card flex flex-col gap-4" noValidate>
      <RequiredLegend />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="category_id"
          label="Type of material"
          required
          state={state}
          help="Decides how it's sold (roll, sheet, length or each) and its waste % from Settings."
        >
          <select
            id="f-category_id"
            name="category_id"
            className="field"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              // A new type means a new way of selling it, so its price unit follows (a sheet isn't priced per metre).
              setPriceUnit(DEFAULT_UNIT[categories.find((c) => c.id === e.target.value)?.sold_by ?? "unit"]);
            }}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field name="supplier_id" label="Supplier" required state={state} help="Who you buy it from. Orders for this product go to this supplier.">
          <select
            id="f-supplier_id"
            name="supplier_id"
            className="field"
            defaultValue={state.values?.supplier_id ?? product?.supplier_id ?? ""}
            aria-invalid={Boolean(state.errors?.supplier_id)}
          >
            <option value="">Choose a supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field name="name" label="Product name" required state={state} defaultValue={product?.name} hint="e.g. Oracal 651 gloss white, ACM 3 mm white/white" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          name="supplier_code"
          label="Supplier's code"
          state={state}
          defaultValue={product?.supplier_code}
          help="Their part number. It goes on the order so they pick the right thing."
        />
        <Field name="colour_name" label="Colour" state={state} defaultValue={product?.colour_name} />
        <Field name="colour_code" label="Colour code" state={state} defaultValue={product?.colour_code} />
      </div>

      {soldBy === "roll" || perRoll ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            name="roll_width_mm"
            label="Roll width (mm)"
            inputMode="decimal"
            state={state}
            defaultValue={num(product?.roll_width_mm)}
            hint="e.g. 1220"
            help="Full width of the roll, e.g. 1220 or 1370. Used to work out the metres needed."
          />
          <Field
            name="roll_length_m"
            label="Roll length (m)"
            inputMode="decimal"
            required={perRoll}
            state={state}
            defaultValue={num(product?.roll_length_m)}
            hint={perRoll ? "Needed because the price is per roll, e.g. 50" : "e.g. 50"}
            help="Metres on a full roll, e.g. 50. Must be filled in when the price is per roll."
          />
        </div>
      ) : null}
      {soldBy === "sheet" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            name="sheet_w_mm"
            label="Sheet width (mm)"
            inputMode="decimal"
            state={state}
            defaultValue={num(product?.sheet_w_mm)}
            hint="e.g. 2440"
            help="Full sheet size as bought, e.g. 2440 × 1220. Used to work out how many sheets."
          />
          <Field name="sheet_h_mm" label="Sheet height (mm)" inputMode="decimal" state={state} defaultValue={num(product?.sheet_h_mm)} hint="e.g. 1220" />
        </div>
      ) : null}
      {soldBy === "length" ? (
        <Field
          name="length_mm"
          label="Length (mm)"
          inputMode="decimal"
          state={state}
          defaultValue={num(product?.length_mm)}
          hint="e.g. 6500"
          help="Length of one bar or extrusion as bought, e.g. 6500."
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="price"
          label="Buy price (before tax)"
          required
          inputMode="decimal"
          state={state}
          defaultValue={product ? (product.price_minor / 100).toFixed(2) : ""}
          hint="Your buy price, e.g. 12.99"
        />
        <Field
          name="price_unit"
          label="Price is per"
          required
          state={state}
          help="What your price buys: one metre off the roll, a whole roll, sheet or length, or one item."
        >
          <select id="f-price_unit" name="price_unit" className="field" value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)}>
            {PRICE_UNITS.map((u) => (
              <option key={u} value={u}>
                {PRICE_UNIT_LABELS[u]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="indoor_outdoor" label="Indoor or outdoor?" state={state} help="Used to warn you if an indoor-only material is put on an outdoor job.">
          <select id="f-indoor_outdoor" name="indoor_outdoor" className="field" defaultValue={state.values?.indoor_outdoor ?? product?.indoor_outdoor ?? ""}>
            <option value="">Not set</option>
            <option value="outdoor">Outdoor</option>
            <option value="indoor">Indoor only</option>
            <option value="both">Indoor or outdoor</option>
          </select>
        </Field>
        {films ? (
          <Field
            name="film_type"
            label="Vinyl type"
            state={state}
            help="Cast bends around curves and vehicles and lasts longer. Calendered is cheaper, for flat surfaces."
          >
            <select id="f-film_type" name="film_type" className="field" defaultValue={state.values?.film_type ?? product?.film_type ?? ""}>
              <option value="">Not set</option>
              <option value="cast">Cast</option>
              <option value="calendered">Calendered</option>
            </select>
          </Field>
        ) : null}
        <Field
          name="life_years"
          label="Outdoor life (years)"
          inputMode="decimal"
          state={state}
          defaultValue={num(product?.life_years)}
          help="The maker's rated outdoor life, from the datasheet."
        />
      </div>
      {films ? (
        <div className="flex items-center gap-1.5">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="needs_laminate_outdoors"
              defaultChecked={state.values ? state.values.needs_laminate_outdoors === "on" : (product?.needs_laminate_outdoors ?? false)}
            />
            Needs a laminate when used outdoors (e.g. printed media)
          </label>
          <HelpTip essential label="a laminate">Printed media needs a clear laminate outside to stop fading and scratching.</HelpTip>
        </div>
      ) : null}
      <TextArea name="install_notes" label="Install notes (for the team)" state={state} defaultValue={product?.install_notes} />
      <Field name="datasheet_url" label="Datasheet link" type="url" state={state} defaultValue={product?.datasheet_url} />
      <div>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
