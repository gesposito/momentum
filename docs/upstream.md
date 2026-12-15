# Upstream issues

momentum works around a few bugs and gaps in Temporal implementations, in Bun, in Luxon's test
suite and, for the migration tool, in TypeScript's API. Each workaround links its issue in a
comment; this list says what the workaround costs and what to delete once the fix ships in every
version momentum supports. The goal is for all of it, and eventually momentum itself, to go away.

| Issue | What momentum does meanwhile | Delete when fixed |
| --- | --- | --- |
| Native `ZonedDateTime` getters recompute the wall clock on every access: V8 ([crbug.com/575359795](https://issues.chromium.org/issues/575359795)) through temporal_rs ([boa-dev/temporal#505](https://github.com/boa-dev/temporal/issues/505#issuecomment-6268798070), where [#756](https://github.com/boa-dev/temporal/issues/756) asked for the cache that [#757](https://github.com/boa-dev/temporal/pull/757) added on 2026-10-21, after temporal_rs v0.2.6, so not yet in V8), and JavaScriptCore ([webkit.org/b/328057](https://bugs.webkit.org/show_bug.cgi?id=328057), imported into Apple's tracker on 2026-10-26) | `wallClock()` reads a ZonedDateTime through one `toPlainDateTime()` (on temporal-polyfill both routes cost the same) | the `toPlainDateTime()` detour |
| [nodejs/node#66847](https://github.com/nodejs/node/issues/66847): V8 before 14.8 (Node 26 has 14.6) formats Temporal objects before 15 October 1582 in the Julian calendar; V8 14.8 fixed it in [3102739e](https://github.com/v8/v8/commit/3102739ec1d85b94e9f314ecb4e89e31c196ae20), and the issue asks Node 26 to backport it | nothing: the codemod's `toLocaleString` and month-name rewrites carry the `julian-dates` difference | that difference, in `packages/migrate/src/differences.ts` and `packages/migrate/src/rules.ts` |
| [oven-sh/bun#40085](https://github.com/oven-sh/bun/issues/40085) ([comment](https://github.com/oven-sh/bun/issues/40085#issuecomment-6265812438)): Bun on macOS uses Apple's ICU | 19 tests in the `[darwin]` section of `packages/luxon/test/bun-known-failures.txt` | that section |
| [oven-sh/bun#46043](https://github.com/oven-sh/bun/issues/46043): snapshots don't call `toJSON()` | one test in `packages/luxon/test/bun-known-failures.txt` | its line |
| [oven-sh/bun#46342](https://github.com/oven-sh/bun/issues/46342): JavaScriptCore's `Date#setMonth` returns an Invalid Date when the result lies more than 8.64e15 ms (the width of `Date`'s range) from the date, so date-fns's `differenceInMonths` and `differenceInQuarters` are wrong on Bun for such spans; see [bun-compatibility.md](bun-compatibility.md) section 7; the fix, [oven-sh/WebKit#616](https://github.com/oven-sh/WebKit/pull/616), is in review | the date-fns property tests keep the pairs of those two within that width where a probe finds the bug (`setMonthSpansTheRange` in `packages/migrate/test/migrateDateFns.test.js`) | the probe and the filter |
| [oven-sh/bun#46865](https://github.com/oven-sh/bun/issues/46865): on macOS with the system's time zone data 2026e, JavaScriptCore rejects `EST5EDT`, `CST6CDT`, `MST7MDT` and `PST8PDT` as time zone identifiers, in `Intl.DateTimeFormat` and Temporal (Bun 1.4.3 and 1.4.4 alike); fixed on Bun's main by [#47281](https://github.com/oven-sh/bun/pull/47281), not yet released; see [bun-compatibility.md](bun-compatibility.md) section 8 | two tests in the `[darwin]` section of `packages/luxon/test/bun-known-failures.txt` | their lines |
| [fullcalendar/temporal-polyfill#118](https://github.com/fullcalendar/temporal-polyfill/issues/118): temporal-polyfill identifies a zone by `Intl.DateTimeFormat`'s `resolvedOptions().timeZone`, which JavaScriptCore (Bun 1.4.3 to 1.4.5) returns as given, as the specification requires, instead of canonicalizing links, so `Asia/Calcutta` and `Asia/Kolkata` compare as different zones (`equals` is false, `since` in days throws "Mismatching time zones"); closed on 2026-11-04 as a known limitation, since native Temporal gets it right and a table of links would add about 1.5 kB gzipped to the polyfill; see [bun-compatibility.md](bun-compatibility.md) section 9 | nothing: momentum compares zone names itself; only the tool's `link-name-equality` test fails, under `MOMENTUM_TEMPORAL=polyfill bun test` | |
| [oven-sh/bun#46051](https://github.com/oven-sh/bun/issues/46051): a matching snapshot fails when the `.snap` file is read-only | nothing: run `bun test` from a writable checkout | |
| [moment/luxon#1828](https://github.com/moment/luxon/issues/1828): Luxon's suite hardcodes U+202F before AM/PM, which Node 26's V8 replaces with a space | `packages/luxon/scripts/sync-tests.ts` compares those 9 strings with Luxon's whitespace-tolerant matcher | the rewrite |
| [microsoft/TypeScript#63869](https://github.com/microsoft/TypeScript/issues/63869): TypeScript 7.0.2's API panics on the type of an empty array literal typed by a tuple with optional elements; [#64080](https://github.com/microsoft/TypeScript/pull/64080) fixes it in 7.1 (beta published 2026-10-20, stable planned 2026-11-24; no 7.0.x backport, by policy) | `typesAt()` in `packages/migrate/src/analyze.ts` halves a batch that panics until the node is isolated, which gets no type, and empty arrays are not asked about | the halving, when the tool moves to TypeScript 7.1 |

Fixed upstream, with their workarounds removed: temporal-polyfill
[#116](https://github.com/fullcalendar/temporal-polyfill/issues/116) and
[#117](https://github.com/fullcalendar/temporal-polyfill/issues/117) in 1.0.7, then
[#113](https://github.com/fullcalendar/temporal-polyfill/pull/113),
[#114](https://github.com/fullcalendar/temporal-polyfill/pull/114) and
[#115](https://github.com/fullcalendar/temporal-polyfill/pull/115) in 1.0.8 (both 2026-11-04;
momentum asks for 1.0.9, whose transitions agree with native Temporal's in every zone), and
temporal-polyfill-lite [#44](https://github.com/fabon-f/temporal-polyfill-lite/pull/44) in 1.0.0
(2026-10-21).

JavaScriptCore's replacement of thin spaces in date ranges is deliberate, so its two allowlisted
tests stay; see [bun-compatibility.md](bun-compatibility.md).
