// tests/unit/formatChatListTime.test.ts
import { describe, it, expect } from "vitest";
import { formatChatListTime, formatChatMessageTime } from "../../src/utils/formatChatListTime";
import { formatDateTime } from "../../src/utils/formatDateTime";

const now = new Date(2026, 9, 13, 15, 0);

describe("formatChatListTime", () => {
  it("shows the clock time for today", () => {
    const date = new Date(2026, 9, 13, 9, 5);

    expect(formatChatListTime(date, now)).toBe("09:05");
  });

  it("shows the clock time across midnight if less than 24 hours have passed", () => {
    const date = new Date(2026, 9, 12, 23, 0);

    expect(formatChatListTime(date, now)).toBe("23:00");
  });

  it("shows the date once 24 hours have passed", () => {
    const date = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    expect(formatChatListTime(date, now)).toBe(
      date.toLocaleDateString(undefined, { day: "numeric", month: "short" })
    );
  });

  it("shows a short date for older days this year", () => {
    const date = new Date(2026, 9, 3, 12, 0);

    expect(formatChatListTime(date, now)).toBe(
      date.toLocaleDateString(undefined, { day: "numeric", month: "short" })
    );
  });

  it("includes the year for days in an earlier year", () => {
    const date = new Date(2025, 11, 30, 12, 0);

    expect(formatChatListTime(date, now)).toBe(
      date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    );
  });
});

describe("formatChatMessageTime", () => {
  const date = new Date(2026, 11, 8, 8, 20);

  it("shows just the 24-hour time for recent messages", () => {
    expect(formatChatMessageTime(date, new Date(2026, 11, 9, 8, 19))).toBe("08:20");
    expect(formatChatMessageTime(new Date(2026, 11, 8, 0), date)).toBe("00:00");
  });

  it("adds the date once a full day has passed", () => {
    expect(formatChatMessageTime(date, new Date(2026, 11, 9, 8, 20))).toBe("8 Dec at 08:20");
  });

  it("shows only the full date for messages older than five calendar months", () => {
    expect(formatChatMessageTime(date, new Date(2027, 4, 8, 8, 20))).toBe("8 Dec at 08:20");
    expect(formatChatMessageTime(date, new Date(2027, 4, 8, 8, 21))).toBe("8 Dec 2026");
  });

  it("uses the last day of the month when the five-month cutoff month is shorter", () => {
    const now = new Date(2027, 6, 31, 8, 20);
    expect(formatChatMessageTime(new Date(2027, 1, 28, 8, 20), now)).toBe("28 Feb at 08:20");
    expect(formatChatMessageTime(new Date(2027, 1, 27, 8, 20), now)).toBe("27 Feb 2027");
  });
});

describe("formatDateTime", () => {
  it("uses a 24-hour clock even for a locale that defaults to AM and PM", () => {
    expect(formatDateTime(new Date(2026, 11, 8, 20, 20), "en-US")).toContain("20:20");
  });
});
