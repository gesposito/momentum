/* global test expect describe beforeEach afterEach */
import { DateTime, Settings, Zone } from "../../src/momentum";

// Luxon behaviour that Luxon's own test suite does not check: each expectation is what Luxon
// 3.7.2 returns for the same input.

// Only a custom zone can report an infinite offset (Luxon's own zones give finite offsets, or NaN
// for an instant they cannot place), and custom zones resolve wall clocks with Luxon's offset
// search (fixOffset) in both cores. An infinite offset, whether the search starts from it as its
// guess or the zone reports it for the result, makes the DateTime invalid input, even for a wall
// clock where the zone's offset is finite; nothing throws.
const SWITCH = Date.UTC(2017, 0, 1);

// +01:00 before 2017 and `offset` from 2017 on; `offset` everywhere when `always` is set
class InfiniteZone extends Zone {
  constructor(offset, always) {
    super();
    this.infinite = offset;
    this.always = always;
  }
  get type() {
    return "custom";
  }
  get name() {
    return `INFINITE${this.infinite}`;
  }
  get isUniversal() {
    return this.always;
  }
  offsetName() {
    return this.name;
  }
  formatOffset() {
    return "+01:00";
  }
  offset(ts) {
    return this.always || ts >= SWITCH ? this.infinite : 60;
  }
  equals(other) {
    return other === this;
  }
  get isValid() {
    return true;
  }
}

function expectInvalidInput(dt) {
  expect([dt.isValid, dt.invalidReason]).toEqual([false, "invalid input"]);
}

describe.each([Infinity, -Infinity])(
  "a custom zone whose offset is %d",
  (offset) => {
    let now;
    beforeEach(() => {
      now = Settings.now;
    });
    afterEach(() => {
      Settings.now = now;
    });

    test("everywhere makes every DateTime in it invalid input", () => {
      const zone = new InfiniteZone(offset, true);
      Settings.now = () => Date.UTC(2017, 0, 15);
      expectInvalidInput(DateTime.fromMillis(0, { zone }));
      expectInvalidInput(
        DateTime.fromObject(
          { year: 2017, month: 3, day: 12, hour: 2, minute: 30 },
          { zone }
        )
      );
      expectInvalidInput(DateTime.fromISO("2017-03-12T02:30", { zone }));
      expectInvalidInput(DateTime.utc(2017, 3, 12).setZone(zone));
      expectInvalidInput(
        DateTime.utc(2017, 3, 12, 2, 30).setZone(zone, { keepLocalTime: true })
      );
      expectInvalidInput(
        DateTime.fromObject(
          { year: 2017, month: 11, day: 5, hour: 1, minute: 30 },
          { zone: "America/New_York" }
        ).setZone(zone, { keepLocalTime: true })
      );
    });

    test("as the guess makes a wall clock invalid input, even where the zone is finite", () => {
      // fromObject and fromISO guess the zone's offset now, which is infinite
      const zone = new InfiniteZone(offset, false);
      Settings.now = () => Date.UTC(2018, 0, 1);
      expectInvalidInput(
        DateTime.fromObject(
          { year: 2016, month: 6, day: 1, hour: 12 },
          { zone }
        )
      );
      expectInvalidInput(
        DateTime.fromObject(
          { year: 2018, month: 6, day: 1, hour: 12 },
          { zone }
        )
      );
      expectInvalidInput(DateTime.fromISO("2016-06-01T12:00", { zone }));
    });

    test("for the result makes arithmetic into it invalid input", () => {
      const zone = new InfiniteZone(offset, false);
      Settings.now = () => Date.UTC(2016, 0, 1);
      const before = DateTime.fromObject(
        { year: 2016, month: 12, day: 31, hour: 12 },
        { zone }
      );
      expect([before.toISO(), before.offset]).toEqual([
        "2016-12-31T12:00:00.000+01:00",
        60,
      ]);
      expectInvalidInput(before.plus({ days: 1 }));
      expectInvalidInput(before.plus({ hours: 24 }));
      expectInvalidInput(before.set({ year: 2018 }));
      // the end of the year is the next year's start minus a millisecond
      expectInvalidInput(before.endOf("year"));
      expectInvalidInput(
        DateTime.utc(2018, 6, 1).setZone(zone, { keepLocalTime: true })
      );
      expect(
        DateTime.utc(2016, 6, 1).setZone(zone, { keepLocalTime: true }).toISO()
      ).toBe("2016-06-01T00:00:00.000+01:00");
    });
  }
);
