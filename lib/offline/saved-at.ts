const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "7:42 am" in the phone's own time zone. */
export function formatClock(date: Date): string {
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h % 12 || 12}:${m} ${h < 12 ? "am" : "pm"}`;
}

/** "7:42 am" if saved today, otherwise "Tue 9 Dec, 7:42 am" so an old copy is obvious. */
export function formatSavedAt(saved: Date, now: Date): string {
  const sameDay = saved.getFullYear() === now.getFullYear() && saved.getMonth() === now.getMonth() && saved.getDate() === now.getDate();
  if (sameDay) return formatClock(saved);
  return `${DAYS[saved.getDay()]} ${saved.getDate()} ${MONTHS[saved.getMonth()]}, ${formatClock(saved)}`;
}

/** Reads the saved-at header value; null if missing or not a date. */
export function parseSavedAt(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Text for the grey bar. Null when there's nothing to say (online and the page is live). */
export function offlineBarText({ online, fromCache, savedAt, now }: { online: boolean; fromCache: boolean; savedAt: Date | null; now: Date }): string | null {
  if (online && !fromCache) return null;
  const time = savedAt ? formatSavedAt(savedAt, now) : null;
  // Online but served from the saved copy means the signal dropped while the page loaded.
  const label = online ? "Weak signal" : "Offline";
  return time ? `${label}: showing what was saved at ${time}` : `${label}: showing the last saved copy`;
}
