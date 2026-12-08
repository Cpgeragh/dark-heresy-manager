// src/utils/formatChatListTime.ts

import { formatClockTime } from "./formatDateTime";

const DAY_MS = 24 * 60 * 60 * 1000;
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function isWithinLastDay(date: Date, now: Date): boolean {
  const age = now.getTime() - date.getTime();
  return age >= 0 && age < DAY_MS;
}

function fiveMonthsBefore(date: Date): Date {
  const cutoff = new Date(date);
  const day = cutoff.getDate();
  cutoff.setDate(1);
  cutoff.setMonth(cutoff.getMonth() - 5);
  const daysInMonth = new Date(cutoff.getFullYear(), cutoff.getMonth() + 1, 0).getDate();
  cutoff.setDate(Math.min(day, daysInMonth));
  return cutoff;
}

export function formatChatListTime(date: Date, now: Date = new Date()): string {
  if (isWithinLastDay(date, now)) return formatClockTime(date);
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

export function formatChatMessageTime(date: Date, now: Date = new Date()): string {
  if (isWithinLastDay(date, now)) return formatClockTime(date);
  if (date < fiveMonthsBefore(now)) return fullDate.format(date);
  return `${shortDate.format(date)} at ${formatClockTime(date)}`;
}
