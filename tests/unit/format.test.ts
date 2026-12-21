import { describe, expect, it } from "vitest";
import { collegeDateLabel, formatMinutes } from "@/lib/format";

describe("collegeDateLabel", () => {
  const today = "2026-12-14";

  it("shows due dates for open work and flags overdue items", () => {
    expect(collegeDateLabel("not_started", "2026-12-20", today)).toBe("Due 20 Dec 2026");
    expect(collegeDateLabel("in_progress", "2026-12-14", today)).toBe("Due 14 Dec 2026");
    expect(collegeDateLabel("in_progress", "2026-12-01", today)).toBe("Overdue, due 1 Dec 2026");
  });

  it("shows the hand-in date once submitted or graded", () => {
    expect(collegeDateLabel("submitted", "2026-12-01", today)).toBe("Handed in 1 Dec 2026");
    expect(collegeDateLabel("graded", "2026-11-03", today)).toBe("Handed in 3 Nov 2026");
  });
});

describe("formatMinutes", () => {
  it("writes hours and minutes the short way", () => {
    expect(formatMinutes(45)).toBe("45 min");
    expect(formatMinutes(120)).toBe("2 h");
    expect(formatMinutes(90)).toBe("1 h 30 min");
  });
});
