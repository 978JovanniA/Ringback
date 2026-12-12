type Parts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

export function zonedParts(date: Date, timeZone: string): Parts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

function zoneOffsetMs(date: Date, timeZone: string) {
  const parts = zonedParts(date, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

export function zonedTimeToUtc(
  timeZone: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
) {
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const offset = zoneOffsetMs(guess, timeZone);
  const instant = new Date(guess.getTime() - offset);
  const corrected = zoneOffsetMs(instant, timeZone);
  if (corrected !== offset) {
    return new Date(guess.getTime() - corrected);
  }
  return instant;
}

export function addCalendarDays(year: number, month: number, day: number, days: number) {
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

export function zonedDayRange(timeZone: string, now = new Date(), dayOffset = 0) {
  const parts = zonedParts(now, timeZone);
  const shifted = addCalendarDays(parts.year, parts.month, parts.day, dayOffset);
  const start = zonedTimeToUtc(timeZone, shifted.year, shifted.month, shifted.day, 0, 0);
  const next = addCalendarDays(shifted.year, shifted.month, shifted.day, 1);
  const end = zonedTimeToUtc(timeZone, next.year, next.month, next.day, 0, 0);
  return { start, end };
}

export function parseZonedDateTime(value: string, timeZone: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  return zonedTimeToUtc(timeZone, Number(year), Number(month), Number(day), Number(hour), Number(minute));
}

export function tomorrowMorning(timeZone: string, now = new Date(), hour = 8) {
  const parts = zonedParts(now, timeZone);
  const next = addCalendarDays(parts.year, parts.month, parts.day, 1);
  return zonedTimeToUtc(timeZone, next.year, next.month, next.day, hour, 0);
}

export function formatWhen(date: Date, timeZone: string, now = new Date()) {
  const today = zonedDayRange(timeZone, now, 0);
  const tomorrow = zonedDayRange(timeZone, now, 1);
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  if (date >= today.start && date < today.end) return time;
  if (date >= tomorrow.start && date < tomorrow.end) return `Tomorrow ${time}`;
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatDayHeading(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatClock(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatWait(from: Date, now = new Date()) {
  const minutes = Math.max(0, Math.round((now.getTime() - from.getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return rest ? `${hours} hr ${rest} min` : `${hours} hr`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

export function sameZonedDay(date: Date, timeZone: string, now = new Date()) {
  const range = zonedDayRange(timeZone, now);
  return date >= range.start && date < range.end;
}
