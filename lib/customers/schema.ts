import { z } from "zod";
import { optionalEmail, optionalText, requiredText } from "@/lib/forms";

export const customerSchema = z.object({
  name: requiredText("Customer name", 200),
  contact_name: optionalText(200),
  email: optionalEmail,
  phone: optionalText(50),
  billing_address: optionalText(500),
  notes: optionalText(),
});
export type CustomerInput = z.infer<typeof customerSchema>;

export const siteSchema = z.object({
  address: requiredText("Site address", 500),
  notes: optionalText(),
});
export type SiteInput = z.infer<typeof siteSchema>;
