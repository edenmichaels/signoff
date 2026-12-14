import { z } from "zod";

/** What every install is checked against before "Finish install". */
export const DEFAULT_INSTALL_CHECKLIST = [
  "Sign matches the approved proof",
  "Sign is level and secure",
  "Fixings as per the job sheet",
  "Protective film removed",
  "Site left clean and tidy",
  "Customer shown the finished work",
] as const;

export const checklistItemSchema = z.object({
  label: z.string().min(1).max(120),
  done: z.boolean(),
  done_at: z.string().nullable(),
});
export type ChecklistItem = z.infer<typeof checklistItemSchema>;

/** A saved list, or the default one when the job has none yet (or it can't be read). */
export function checklistItems(saved: unknown): ChecklistItem[] {
  const parsed = z.array(checklistItemSchema).min(1).safeParse(saved);
  return parsed.success ? parsed.data : DEFAULT_INSTALL_CHECKLIST.map((label) => ({ label, done: false, done_at: null }));
}

/** Ticks or unticks one item, keeping when it was ticked. */
export function tickItem(items: ChecklistItem[], index: number, done: boolean, now: Date): ChecklistItem[] {
  if (!Number.isInteger(index) || index < 0 || index >= items.length) throw new Error("That checklist item wasn't found. Reload the page.");
  return items.map((item, i) => (i === index ? { ...item, done, done_at: done ? now.toISOString() : null } : item));
}

/** What still stops "Finish install", in plain words. Empty when it can be finished. */
export function finishBlockers(items: ChecklistItem[], afterPhotos: number): string[] {
  const left = items.filter((i) => !i.done).length;
  return [
    ...(left ? [`Tick the last ${left === 1 ? "item" : `${left} items`} on the checklist.`] : []),
    ...(afterPhotos ? [] : ["Take at least one After photo."]),
  ];
}
