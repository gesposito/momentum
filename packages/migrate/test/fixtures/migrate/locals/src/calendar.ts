import dayjs from "dayjs";

// a Day.js value kept in a constant
const meeting = dayjs("2026-10-19T09:30");
export const meetingHour = meeting.hour();
export const meetingEnd = meeting.add(90, "minute").valueOf();
export const earlier = meeting.isBefore(meeting.add(1, "hour"));
