import { describe, it, expect } from "vitest";
import { formatDuration } from "../src/lib/utils";
import { calculateLateArrival, getTodayDateOnly } from "../src/lib/services/attendance.service";

describe("Attendance Calculation & Compliance Logic", () => {
  it("should accurately format minutes to hours and minutes", () => {
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(60)).toBe("1h 0m");
    expect(formatDuration(135)).toBe("2h 15m");
    expect(formatDuration(480)).toBe("8h 0m");
  });

  it("should normalize timestamps to UTC date-only boundaries", () => {
    const testDate = new Date("2026-11-24T18:45:30.000Z");
    const normalized = getTodayDateOnly(testDate);

    expect(normalized.getUTCHours()).toBe(0);
    expect(normalized.getUTCMinutes()).toBe(0);
    expect(normalized.getUTCSeconds()).toBe(0);
  });

  it("should identify on-time arrival within grace period", () => {
    const onTimeDate = new Date();
    onTimeDate.setHours(9, 10, 0, 0); // 09:10 AM (within 15-min grace of 09:00)

    const result = calculateLateArrival(onTimeDate);
    expect(result.isLate).toBe(false);
    expect(result.lateMinutes).toBe(0);
  });

  it("should detect late arrivals beyond configured schedule and grace period", () => {
    const lateDate = new Date();
    lateDate.setHours(9, 45, 0, 0); // 09:45 AM (45 minutes late against 09:00)

    const result = calculateLateArrival(lateDate);
    expect(result.isLate).toBe(true);
    expect(result.lateMinutes).toBe(45);
  });
});
