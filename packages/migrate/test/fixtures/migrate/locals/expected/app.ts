import { DateTime } from "@momentum-js/luxon";

const ROME = "Europe/Rome";

// constants used only by expressions that convert become Temporal values
const launch = Temporal.Instant.fromEpochMilliseconds(1494833055123).toZonedDateTimeISO(ROME);
export const launchYear = launch.year;
export const launchHour = launch.hour;
export const launchDate = launch.toPlainDate().toString();

// one constant built from another, and the two compared
const landing = launch.add({ hours: 2 });
export const landingHour = landing.hour;
export const inOrder = Temporal.ZonedDateTime.compare(launch, landing) < 0;

// the annotation follows the value
const epoch: Temporal.ZonedDateTime = Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO("UTC");
export const epochYear = epoch.year;

// inside a function, read in a closure
export function minutesAfterLaunch(): number[] {
  const start = Temporal.Instant.fromEpochMilliseconds(1494833055123).toZonedDateTimeISO(ROME);
  return [0, 30].map((m) => start.minute + m);
}
export const minutesAfter = minutesAfterLaunch();

// a parameter of the same name is another variable
const parsed = Temporal.Instant.from("2017-05-15T09:24:15.123+02:00").toZonedDateTimeISO(Temporal.Now.timeZoneId());
export const parsedMillis = parsed.epochMilliseconds;
function format(parsed: DateTime): string {
  return parsed.toFormat("yyyy-MM-dd");
}

// constants that stay momentum values
function make() {
  const value = DateTime.fromMillis(0, { zone: "UTC" });
  return value;
}
export const madeYear = make().year;

const passed = DateTime.fromMillis(1494833055123, { zone: ROME });
export const passedText = format(passed);
export const passedYear = passed.year;

const formatted = DateTime.fromMillis(1494833055123, { zone: ROME });
export const formattedLabel = formatted.toFormat("DDD");
export const formattedYear = formatted.year;

const cast = DateTime.fromMillis(1494833055123, { zone: ROME }) as DateTime;
export const castYear = cast.year;

const wrapped = DateTime.fromMillis(1494833055123, { zone: ROME });
export const payload = JSON.stringify({ wrapped });

export const exported = DateTime.fromMillis(1494833055123, { zone: ROME });
export const exportedYear = exported.year;

let mutable = DateTime.fromMillis(1494833055123, { zone: ROME });
mutable = mutable.plus({ hours: 1 });
export const mutableHour = mutable.hour;

const aliased = DateTime.fromMillis(1494833055123, { zone: ROME });
const alias = aliased;
export const aliasYear = alias.year;
export const aliasedYear = aliased.year;

const typed = DateTime.fromMillis(1494833055123, { zone: ROME });
export const typedYear: typeof typed.year = typed.year;
