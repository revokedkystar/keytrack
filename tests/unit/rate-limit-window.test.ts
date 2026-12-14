import { describe, expect, it } from "vitest";
import { nextWindowState } from "@/lib/rate-limit-window";

const RULE = { limit: 3, windowMs: 60_000 };
const START = new Date("2026-12-08T10:00:00.000Z");

describe("nextWindowState", () => {
  it("starts a window on the first attempt", () => {
    expect(nextWindowState(null, START, RULE)).toMatchObject({
      count: 1,
      windowStart: START,
      isLimited: false,
    });
  });

  it("limits once the count passes the rule", () => {
    let state = nextWindowState(null, START, RULE);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      state = nextWindowState(state, new Date(START.getTime() + 1000), RULE);
    }
    expect(state.count).toBe(4);
    expect(state.isLimited).toBe(true);
    expect(state.retryAfterSeconds).toBe(59);
  });

  it("resets after the window ends", () => {
    const state = nextWindowState(
      { count: 9, windowStart: START },
      new Date(START.getTime() + 60_000),
      RULE,
    );
    expect(state).toMatchObject({ count: 1, isLimited: false });
  });
});
