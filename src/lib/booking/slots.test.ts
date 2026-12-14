import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { generateSlots, type SlotConfig, type SlotInput } from "./slots";

// Asia/Tehran is a fixed UTC+03:30 (no DST), which keeps the expectations simple.
const config: SlotConfig = {
  timezone: "Asia/Tehran",
  bufferMinutes: 15,
  minNoticeHours: 12,
  maxDaysAhead: 45,
  slotStepMinutes: 30,
};

// Wed 2026-12-16, weekday 3 (Sunday = 0), 09:00-12:00 host time.
const wednesdayRule = { weekday: 3, startMinute: 9 * 60, endMinute: 12 * 60 };
const base: SlotInput = {
  config,
  rules: [wednesdayRule],
  busy: [],
  blocks: [],
  from: new Date("2026-12-15T00:00:00Z"),
  to: new Date("2026-12-18T00:00:00Z"),
  durationMinutes: 30,
  now: new Date("2026-12-14T08:00:00Z"),
};

const iso = (slots: Date[]) => slots.map((d) => d.toISOString());

describe("generateSlots", () => {
  it("emits every step inside the window, converted to UTC", () => {
    assert.deepEqual(iso(generateSlots(base)), [
      "2026-12-16T05:30:00.000Z",
      "2026-12-16T06:00:00.000Z",
      "2026-12-16T06:30:00.000Z",
      "2026-12-16T07:00:00.000Z",
      "2026-12-16T07:30:00.000Z",
      "2026-12-16T08:00:00.000Z",
    ]);
  });

  it("returns nothing without rules", () => {
    assert.deepEqual(generateSlots({ ...base, rules: [] }), []);
  });

  it("never lets a meeting run past the end of the window", () => {
    const slots = generateSlots({ ...base, durationMinutes: 60 });
    assert.equal(iso(slots).at(-1), "2026-12-16T07:30:00.000Z");
  });

  it("pads busy intervals with the buffer", () => {
    const busy = [
      {
        start: new Date("2026-12-16T06:00:00Z"),
        end: new Date("2026-12-16T06:30:00Z"),
      },
    ];
    const got = iso(generateSlots({ ...base, busy }));
    // 05:30 would end exactly at the busy start but must keep 15 min of buffer.
    assert.ok(!got.includes("2026-12-16T05:30:00.000Z"));
    assert.ok(!got.includes("2026-12-16T06:00:00.000Z"));
    assert.ok(!got.includes("2026-12-16T06:30:00.000Z"));
    assert.ok(got.includes("2026-12-16T07:00:00.000Z"));
  });

  it("respects time-off blocks exactly (no buffer)", () => {
    const blocks = [
      {
        start: new Date("2026-12-16T06:00:00Z"),
        end: new Date("2026-12-16T07:00:00Z"),
      },
    ];
    const got = iso(generateSlots({ ...base, blocks }));
    assert.ok(got.includes("2026-12-16T05:30:00.000Z"));
    assert.ok(!got.includes("2026-12-16T06:30:00.000Z"));
    assert.ok(got.includes("2026-12-16T07:00:00.000Z"));
  });

  it("enforces minimum notice", () => {
    const now = new Date("2026-12-16T00:00:00Z");
    const got = iso(generateSlots({ ...base, now }));
    // notice = 12h -> earliest 12:00Z, after the whole day's window.
    assert.deepEqual(got, []);
  });

  it("enforces the booking horizon", () => {
    const got = generateSlots({
      ...base,
      config: { ...config, maxDaysAhead: 1 },
    });
    assert.deepEqual(got, []);
  });
});
