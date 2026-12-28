/**
 * Guards the ten midnights of the New Year page.
 *
 * They are written by hand as UTC instants, and a wrong one sends people to a
 * party that is already over, or has not started. The IANA zone of each city is
 * the independent source here: it says when midnight falls on that very day,
 * daylight saving included.
 */

import { describe, expect, it } from "vitest";

import {
  LIVE_END_MS,
  LIVES,
  liveState,
  NEW_YEAR_MS,
  SWISS_LIVE,
  swissTime,
} from "@features/live-2027/lib/lives";

const HOUR_MS = 60 * 60 * 1000;

const ZONES: Record<string, string> = {
  sydney: "Australia/Sydney",
  tokyo: "Asia/Tokyo",
  mumbai: "Asia/Kolkata",
  dubai: "Asia/Dubai",
  switzerland: "Europe/Zurich",
  london: "Europe/London",
  rio: "America/Sao_Paulo",
  newYork: "America/New_York",
  mexico: "America/Mexico_City",
  losAngeles: "America/Los_Angeles",
};

const localDateTime = (ms: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    dateStyle: "short",
    timeStyle: "medium",
    hourCycle: "h23",
  }).format(ms);

/** "GMT+5:30", worked out from how early this midnight falls before the UTC one. */
const offsetLabel = (midnightMs: number) => {
  const minutes = (Date.UTC(2027, 0, 1) - midnightMs) / 60_000;
  if (minutes === 0) return "GMT";

  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  return `GMT${minutes > 0 ? "+" : "-"}${hours}${rest ? `:${rest}` : ""}`;
};

describe("the ten streams", () => {
  it.each(LIVES)("strikes midnight on time in $key", (live) => {
    expect(localDateTime(live.midnightMs, ZONES[live.key])).toBe("01/01/2027, 00:00:00");
    expect(live.gmt).toBe(offsetLabel(live.midnightMs));
  });

  it("gives the Swiss time of each midnight, first to last", () => {
    expect(LIVES.map((live) => [live.key, swissTime(live.midnightMs)])).toEqual([
      ["sydney", "14:00"],
      ["tokyo", "16:00"],
      ["mumbai", "19:30"],
      ["dubai", "21:00"],
      ["switzerland", "00:00"],
      ["london", "01:00"],
      ["rio", "04:00"],
      ["newYork", "06:00"],
      ["mexico", "07:00"],
      ["losAngeles", "09:00"],
    ]);
  });

  it("points each of them to its own video", () => {
    expect(new Set(LIVES.map((live) => live.videoId)).size).toBe(10);
  });

  it("stops them two hours after midnight, except the Swiss one", () => {
    for (const live of LIVES) {
      const expected = live.key === "switzerland" ? LIVE_END_MS : live.midnightMs + 2 * HOUR_MS;

      expect(live.endMs).toBe(expected);
      expect(liveState(live, live.midnightMs - 1)).toBe("before");
      expect(liveState(live, live.midnightMs)).toBe("newYear");
      expect(liveState(live, live.endMs - 1)).toBe("newYear");
      expect(liveState(live, live.endMs)).toBe("over");
    }
  });
});

describe("the Swiss stream", () => {
  it("ends at the moment the page closes", () => {
    expect(Date.parse(SWISS_LIVE.endDate)).toBe(LIVE_END_MS);
  });

  it("was running before it went public, and well before midnight", () => {
    expect(Date.parse(SWISS_LIVE.startDate)).toBeLessThan(Date.parse(SWISS_LIVE.publishedDate));
    expect(Date.parse(SWISS_LIVE.publishedDate)).toBeLessThan(NEW_YEAR_MS);
  });
});
