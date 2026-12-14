/** Text message to the customer with their quote link, typed in ready to send. */
export function quoteSmsBody({
  contactName,
  jobTitle,
  link,
  shopName,
}: {
  contactName: string | null;
  jobTitle: string;
  link: string;
  shopName: string;
}): string {
  const first = contactName?.trim().split(/\s+/)[0] || "there";
  return `Hi ${first}, your quote for ${jobTitle.trim()} is ready: ${link}\nFrom ${shopName.trim()}`;
}
