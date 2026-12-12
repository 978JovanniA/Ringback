import { describe, expect, it } from "vitest";
import { compareOpenCallbacks } from "../src/lib/sort";
import { renderTemplate, escapeXml } from "../src/lib/template";
import { buildVoicemailTwiml } from "../src/lib/twilio";
import { formatPhone, isValidPhone, normalizePhone, phoneKey } from "../src/lib/phones";
import { zonedTimeToUtc } from "../src/lib/time";
import { inferUrgency } from "../src/lib/urgency";
import { sqliteFilePath } from "../src/lib/sqlite-path";

describe("sqlite path", () => {
  it("points a volume URL at an absolute file and keeps local paths under prisma", () => {
    expect(sqliteFilePath("file:/data/ringback.db", "/app")).toBe("/data/ringback.db");
    expect(sqliteFilePath("file:///data/ringback.db", "/app")).toBe("/data/ringback.db");
    expect(sqliteFilePath("file:./dev.db", "/app")).toBe("/app/prisma/dev.db");
  });
});

describe("phones", () => {
  it("normalizes US numbers to E.164", () => {
    expect(normalizePhone("(512) 555-0148")).toBe("+15125550148");
    expect(normalizePhone("5125550148")).toBe("+15125550148");
    expect(normalizePhone("+1 512 555 0148")).toBe("+15125550148");
    expect(phoneKey("+15125550148")).toBe("5125550148");
    expect(formatPhone("+15125550148")).toBe("(512) 555-0148");
    expect(isValidPhone("555")).toBe(false);
    expect(isValidPhone("512-555-0148")).toBe(true);
  });
});

describe("urgency", () => {
  it("ranks safety words above time pressure", () => {
    expect(inferUrgency("there is a hot smell behind the stove")).toBe("emergency");
    expect(inferUrgency("I smell smoke in the panel")).toBe("emergency");
    expect(inferUrgency("no heat in the house")).toBe("emergency");
    expect(inferUrgency("Can you call me today? The inspection is before Friday")).toBe("high");
    expect(inferUrgency("Not an emergency, the disposal keeps tripping")).toBe("high");
    expect(inferUrgency("This is an emergency, I smell smoke")).toBe("emergency");
    expect(inferUrgency("Need a ceiling fan swapped")).toBe("normal");
    expect(inferUrgency("")).toBe("normal");
  });
});

describe("template", () => {
  it("fills the business name and escapes XML", () => {
    expect(renderTemplate("Sorry, this is {business}.", "Hart Electric")).toBe("Sorry, this is Hart Electric.");
    expect(escapeXml("A & B Electric")).toBe("A &amp; B Electric");
    const twiml = buildVoicemailTwiml("A & B Electric");
    expect(twiml).toContain("A &amp; B Electric");
    expect(twiml).toContain("<Record");
    expect(twiml).toContain("/api/webhooks/twilio/recording");
  });
});

describe("sort", () => {
  it("puts emergencies ahead of older normal calls", () => {
    const sorted = [
      { urgency: "normal", calledAt: new Date("2026-01-01T00:00:00Z") },
      { urgency: "emergency", calledAt: new Date("2026-01-02T00:00:00Z") },
      { urgency: "high", calledAt: new Date("2026-01-01T12:00:00Z") },
    ].sort(compareOpenCallbacks);
    expect(sorted.map((row) => row.urgency)).toEqual(["emergency", "high", "normal"]);
  });
});

describe("time zones", () => {
  it("converts a Chicago afternoon to UTC in December", () => {
    const utc = zonedTimeToUtc("America/Chicago", 2026, 12, 12, 14, 0);
    expect(utc.toISOString()).toBe("2026-12-12T20:00:00.000Z");
  });
});
