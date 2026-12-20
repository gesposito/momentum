/* global expect */
// The shortcuts of the catalog (rules.ts: Shape, epochOf, inZone) promise the same value and the
// same throws as the text the rules write without them (withoutShortcuts). These helpers evaluate
// both texts of a rewrite with the same variables and with the clock stopped at the same
// nanosecond, so that rewrites of the current time compare too.

import { fc } from "../../luxon/test/momentum/fastCheck";

const T = globalThis.Temporal;

/** Temporal with its clock stopped at `ns` (epoch nanoseconds), in the system zone. */
export function stoppedAt(ns) {
  const instant = () => T.Instant.fromEpochNanoseconds(ns);
  const zoned = (zone = T.Now.timeZoneId()) =>
    instant().toZonedDateTimeISO(zone);
  return {
    __proto__: T,
    Now: {
      instant,
      timeZoneId: () => T.Now.timeZoneId(),
      zonedDateTimeISO: zoned,
      plainDateTimeISO: (zone) => zoned(zone).toPlainDateTime(),
      plainDateISO: (zone) => zoned(zone).toPlainDate(),
      plainTimeISO: (zone) => zoned(zone).toPlainTime(),
    },
  };
}

// The clock: any instant from a day inside Temporal's range, the domain of the catalog's rewrites
// of the current time (momentum has no valid DateTime on the outermost day either). On the first
// day, the rounding in `Temporal.Now.zonedDateTimeISO().round(...)` throws west of UTC (the wall
// clock's date is outside Temporal's range, CheckISODaysRange), where the shortcut does not.
const DAY = 86400000000000n;
const first = -8640000000000000000000n + DAY;
const last = 8640000000000000000000n - DAY;
export const clock = fc.oneof(
  fc.bigInt({ min: first, max: last }),
  fc.bigInt({ min: first, max: first + 1000000000n }),
  fc.bigInt({ min: last - 1000000000n, max: last })
);

const tag = (x) => Object.prototype.toString.call(x);

/** What a text gives: its value, or the name of the error it throws. */
function run(text, vars, temporal) {
  const names = Object.keys(vars);
  // a text that does not parse is a bug in the rule, not a throw to compare
  // eslint-disable-next-line no-new-func
  const f = new Function(...names, "Temporal", `return (${text});`);
  try {
    return { value: f(...names.map((n) => vars[n]), temporal) };
  } catch (error) {
    // Temporal's errors may come from another realm (jestjs/jest#16504): compare by name
    return { threw: error?.constructor?.name ?? String(error) };
  }
}

/**
 * The shortcut text and the plain one agree: both throw the same kind of error, or give the same
 * value (a ZonedDateTime with the same instant, zone and calendar; a Date or a number alike).
 */
export function sameAsPlain(short, plain, vars, ns) {
  expect(short.kind).toBe("rewrite");
  expect(plain.kind).toBe("rewrite");
  expect(short.differences).toEqual(plain.differences);
  expect(short.text.length).toBeLessThanOrEqual(plain.text.length);
  const temporal = stoppedAt(ns);
  const a = run(short.text, vars, temporal);
  const b = run(plain.text, vars, temporal);
  if ("threw" in b) {
    expect(a).toEqual(b);
    return;
  }
  expect(a).not.toHaveProperty("threw");
  expect(tag(a.value)).toBe(tag(b.value));
  if (tag(b.value) === "[object Date]")
    expect(a.value.getTime()).toBe(b.value.getTime());
  else if (typeof b.value === "object" && b.value !== null)
    expect(String(a.value)).toBe(String(b.value));
  else expect(a.value).toBe(b.value);
}
