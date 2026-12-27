const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const archiveDate = (day: string) => shortDate.format(Date.parse(day));

// Only accession dates count. Research updates and photo edits don't reset the clock.
export function recentlyAdded(day?: string, now = Date.now()) {
  if (!day) return false;
  const age = now - Date.parse(day);
  return age >= 0 && age < 30 * 86_400_000;
}
