import type { z } from "zod";
import { fieldErrors, formToObject } from "@/lib/forms";
import type { FormState } from "@/components/form";

/** Validates a form with Zod. Returns either the clean data or a FormState full of messages. */
export function parseForm<T extends z.ZodType>(
  schema: T,
  form: FormData,
): { data: z.infer<T>; error?: undefined } | { data?: undefined; error: FormState } {
  const values = formToObject(form);
  const result = schema.safeParse(values);
  if (!result.success) {
    return {
      error: { ok: false, message: "Check the highlighted fields.", errors: fieldErrors(result.error), values },
    };
  }
  return { data: result.data };
}

/** Turns a database error into words a person can act on. */
export function friendlyDbError(message: string | undefined): string {
  if (!message) return "Something went wrong. Try again.";
  if (/row-level security|permission denied/i.test(message)) {
    return "Your role doesn't allow that. Ask the shop owner.";
  }
  if (/duplicate key/i.test(message)) return "That already exists.";
  return message;
}
