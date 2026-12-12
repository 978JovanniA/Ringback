import { beforeEach, describe, expect, it } from "vitest";
import { GET as health } from "../src/app/api/health/route";
import { assignTwilioNumber, registerOwner } from "../src/lib/accounts";
import { captureMissedCall, listQueue } from "../src/lib/callbacks";
import { listClients } from "../src/lib/clients";
import { prisma } from "../src/lib/db";
import { runReminders } from "../src/lib/reminders";
import { createShop, resetDb } from "./helpers";

beforeEach(resetDb);

describe("health", () => {
  it("answers ok when the database is reachable", async () => {
    const response = await health();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});

describe("accounts", () => {
  it("creates an isolated trial business", async () => {
    const first = await registerOwner({ name: "Ada Volt", email: "ada@volt.test", password: "ladder-day" });
    const second = await registerOwner({ name: "Bea Pipe", email: "bea@pipe.test", password: "ladder-day" });
    expect(first.subscription.plan).toBe("trial");
    expect(first.subscription.status).toBe("trialing");
    expect(first.subscription.stripeCustomerId).toBe("");
    expect(first.business.onboardingComplete).toBe(false);
    await captureMissedCall({
      businessId: first.business.id,
      from: "+15125551111",
      callSid: "CA_ada",
      transcription: "no power in the kitchen",
      demoSend: true,
    });
    expect(await listQueue(first.business.id, "open")).toHaveLength(1);
    expect(await listQueue(second.business.id, "open")).toHaveLength(0);
    expect(await listClients(second.business.id, "")).toHaveLength(0);
    await expect(registerOwner({ name: "Ada Volt", email: "ada@volt.test", password: "ladder-day" })).rejects.toThrow(
      /already exists/,
    );
  });

  it("refuses a Twilio number that another business already has", async () => {
    const alpha = await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    const bravo = await createShop({ name: "B Plumbing" });
    await expect(assignTwilioNumber(bravo.id, "(512) 555-1001")).rejects.toThrow(/another business/);
    const updated = await assignTwilioNumber(bravo.id, "737-555-0100");
    expect(updated.twilioNumber).toBe("+17375550100");
    const still = await prisma.business.findUniqueOrThrow({ where: { id: alpha.id } });
    expect(still.twilioNumber).toBe("+15125551001");
  });
});

describe("reminders", () => {
  it("skips snoozed calls and other businesses", async () => {
    const shop = await createShop({ name: "A Electric", twilioNumber: "+15125551001", threshold: 30 });
    const other = await createShop({ name: "B Plumbing", twilioNumber: "+15125551002", threshold: 30 });
    const snoozed = await captureMissedCall({
      businessId: shop.id,
      from: "+15125553333",
      calledAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      callSid: "CA_snooze",
      demoSend: true,
    });
    await prisma.callback.update({
      where: { id: snoozed.id },
      data: { snoozeUntil: new Date(Date.now() + 60 * 60 * 1000) },
    });
    await captureMissedCall({
      businessId: other.id,
      from: "+15125554444",
      calledAt: new Date(Date.now() - 10 * 60 * 1000),
      callSid: "CA_recent",
      demoSend: true,
    });
    const result = await runReminders();
    expect(result.reminded).toBe(0);
    expect(await prisma.notification.count({ where: { businessId: shop.id } })).toBe(0);
  });
});
