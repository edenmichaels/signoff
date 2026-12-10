/** Text message to the customer with their proof link, typed in ready to send. */
export function proofSmsBody({ contactName, jobTitle, link, shopName }: { contactName: string | null; jobTitle: string; link: string; shopName: string }): string {
  const first = contactName?.trim().split(/\s+/)[0] || "there";
  return `Hi ${first}, your proof for ${jobTitle.trim()} is ready to check: ${link}\nFrom ${shopName.trim()}`;
}

/**
 * An `sms:` link that opens the phone's own messages app with the text filled in.
 * `sms:NUMBER?&body=` (or `sms:?&body=` with no number) works on both iPhone and Android.
 */
export function smsHref(phone: string | null, body: string): string {
  const number = (phone ?? "").replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  return `sms:${number}?&body=${encodeURIComponent(body)}`;
}
