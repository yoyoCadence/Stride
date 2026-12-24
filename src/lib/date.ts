const DATE_FORMATTER = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function toIsoDate(date: Date): string {
  return DATE_FORMATTER.format(date);
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function addDays(dateString: string, days: number): string {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function getDateFromDateTime(dateTimeIso: string): string {
  return toIsoDate(new Date(dateTimeIso));
}

export function getWeekKey(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00`);
  const day = date.getDay();
  const distanceToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + distanceToMonday);
  return toIsoDate(date);
}

export function isWithinLastNDays(dateString: string, days: number, fromDate: string) {
  const from = new Date(`${fromDate}T00:00:00`).getTime();
  const target = new Date(`${dateString}T00:00:00`).getTime();
  // round: a day across a daylight-saving change is 23 or 25 hours long, not 24
  const diffDays = Math.round((from - target) / (24 * 60 * 60 * 1000));
  return diffDays >= 0 && diffDays < days;
}
