import {
  formatClockTime,
  formatDateKey,
  formatNumber,
  formatPercent,
  formatSpokenDuration,
} from "./format";

// ICU versions differ on which space they use inside a formatted value (a plain
// space, U+00A0 or U+202F before "AM" or "%"). Compare the visible text, not the
// exact space, so a Node upgrade does not fail these tests.
const visible = (value: string) => value.replace(/\s/g, " ");

const locale = (formatTag: string, uses24HourClock: boolean | null = null) => ({
  formatTag,
  uses24HourClock,
});

describe("formatClockTime", () => {
  it("uses a 12-hour clock where the device does", () => {
    expect(visible(formatClockTime(540, locale("en-US", false)))).toBe("9:00 AM");
    expect(visible(formatClockTime(20 * 60 + 30, locale("en-US", false)))).toBe("8:30 PM");
    expect(visible(formatClockTime(0, locale("en-US", false)))).toBe("12:00 AM");
  });

  it("uses a 24-hour clock for German, which the old formatter never did", () => {
    expect(formatClockTime(540, locale("de-DE"))).toBe("9:00");
    expect(formatClockTime(20 * 60 + 30, locale("de-DE"))).toBe("20:30");
  });

  it("follows the device's 24-hour switch over the region's default", () => {
    // iOS lets a US player turn on 24-hour time without changing region.
    expect(formatClockTime(540, locale("en-US", true))).toBe("09:00");
  });

  it("shows midnight as 0:00 on a 24-hour clock, never 24:00", () => {
    expect(formatClockTime(0, locale("de-DE", true))).toBe("0:00");
  });
});

describe("formatDateKey", () => {
  it("formats a calendar key in each language's own date order", () => {
    expect(formatDateKey("2026-11-04", locale("en-US"))).toBe("Nov 4, 2026");
    expect(formatDateKey("2026-11-04", locale("de-DE"))).toBe("4. Nov. 2026");
    expect(formatDateKey("2026-11-04", locale("ja-JP"))).toBe("2026年11月4日");
  });

  it("does not shift the day across time zones", () => {
    // The key is a local calendar date, so it must never render as the 3rd or 5th.
    expect(formatDateKey("2026-01-01", locale("en-US"))).toBe("Jan 1, 2026");
    expect(formatDateKey("2026-12-31", locale("en-US"))).toBe("Dec 31, 2026");
  });
});

describe("formatPercent", () => {
  it("places the sign the way each language does", () => {
    expect(formatPercent(62, locale("en-US"))).toBe("62%");
    expect(visible(formatPercent(62, locale("de-DE")))).toBe("62 %");
    expect(visible(formatPercent(62, locale("fr-FR")))).toBe("62 %");
  });

  it("rounds to a whole number", () => {
    expect(formatPercent(33.4, locale("en-US"))).toBe("33%");
  });
});

describe("formatNumber", () => {
  it("groups digits by locale", () => {
    expect(formatNumber(1000, locale("en-US"))).toBe("1,000");
    expect(formatNumber(1000, locale("de-DE"))).toBe("1.000");
    expect(visible(formatNumber(1000, locale("fr-FR")))).toBe("1 000");
  });
});

describe("formatSpokenDuration", () => {
  it("reads a time as words, with units, for screen readers", () => {
    expect(formatSpokenDuration(272)).toBe("4 minutes 32 seconds");
    expect(formatSpokenDuration(3725)).toBe("1 hour 2 minutes 5 seconds");
  });

  it("uses the singular for one of anything", () => {
    expect(formatSpokenDuration(61)).toBe("1 minute 1 second");
  });

  it("leaves out zero parts", () => {
    expect(formatSpokenDuration(120)).toBe("2 minutes");
    expect(formatSpokenDuration(3600)).toBe("1 hour");
  });

  it("says 0 seconds rather than nothing", () => {
    expect(formatSpokenDuration(0)).toBe("0 seconds");
  });
});
