const clockOptions = { hourCycle: "h23" } as const;
const clockFormatter = new Intl.DateTimeFormat("en-GB", {
  ...clockOptions,
  hour: "2-digit",
  minute: "2-digit",
});

export function formatClockTime(date: Date): string {
  return clockFormatter.format(date);
}

export function formatDateTime(date: Date, locale?: string): string {
  return date.toLocaleString(locale, clockOptions);
}
