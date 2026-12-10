/** Google Maps search link for a site address, or null when there's no address to search for. */
export function mapsUrl(address: string | null | undefined): string | null {
  const query = address?.trim().replace(/\s+/g, " ");
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
