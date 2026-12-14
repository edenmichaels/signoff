import { z } from "zod";

export const approveSchema = z.object({
  name: z
    .string({ error: "Type your full name." })
    .trim()
    .min(2, { error: "Type your full name." })
    .max(120, { error: "That name is too long." })
    .regex(/\p{L}/u, { error: "Type your full name." }),
  agree: z.literal(["on", true, "true"], { error: "Tick the box to say the proof is right." }),
});

const pinSchema = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

export const changesSchema = z.object({
  name: z.string().trim().max(120).optional().nullable(),
  comments: z
    .array(
      z.object({
        text: z
          .string()
          .trim()
          .min(1, { error: "Write what you'd like changed." })
          .max(2000, { error: "Keep each comment under 2000 characters." }),
        pin: pinSchema.nullable().optional(),
      }),
    )
    .min(1, { error: "Write at least one comment about what to change." })
    .max(20, { error: "That's a lot of comments. Please combine some." }),
});
export type ChangesInput = z.infer<typeof changesSchema>;

/** The email box and "Email it" tick when sending a customer a proof or quote link. */
export const sendLinkSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(320)
    .optional()
    .transform((v) => v || null)
    .pipe(z.email({ error: "That email address doesn't look right." }).nullable()),
  emailIt: z.boolean(),
});
