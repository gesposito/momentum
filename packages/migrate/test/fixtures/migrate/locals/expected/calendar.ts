import dayjs from "dayjs";

// a Day.js value kept in a constant
const meeting = Temporal.PlainDateTime.from("2026-10-19T09:30").toZonedDateTime(Temporal.Now.timeZoneId());
export const meetingHour = meeting.hour;
export const meetingEnd = meeting.add({ minutes: 90 }).epochMilliseconds;
export const earlier = Temporal.ZonedDateTime.compare(meeting, meeting.add({ hours: 1 })) < 0;
