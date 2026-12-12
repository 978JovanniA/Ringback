import twilio from "twilio";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as voiceRoute } from "../src/app/api/webhooks/twilio/voice/route";
import { POST as smsRoute } from "../src/app/api/webhooks/twilio/sms/route";
import { POST as recordingRoute } from "../src/app/api/webhooks/twilio/recording/route";
import { POST as transcriptionRoute } from "../src/app/api/webhooks/twilio/transcription/route";
import { GET as cronRoute } from "../src/app/api/cron/reminders/route";
import { prisma } from "../src/lib/db";
import { captureMissedCall, listQueue, setCallbackStatus } from "../src/lib/callbacks";
import { createShop, formRequest, resetDb } from "./helpers";

beforeEach(resetDb);

describe("voice webhook", () => {
  it("logs the missed call on the business that owns the number and texts in that name", async () => {
    const alpha = await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    const bravo = await createShop({ name: "B Plumbing", twilioNumber: "+15125551002" });
    const response = await voiceRoute(
      formRequest("/api/webhooks/twilio/voice", {
        From: "+15125557777",
        To: "+15125551001",
        CallSid: "CA_alpha_1",
        CallStatus: "ringing",
      }),
    );
    expect(response.status).toBe(200);
    const xml = await response.text();
    expect(xml).toContain("A Electric");
    expect(xml).toContain("<Record");
    expect(xml).not.toContain("B Plumbing");

    const alphaCalls = await prisma.callback.findMany({ where: { businessId: alpha.id } });
    const bravoCalls = await prisma.callback.findMany({ where: { businessId: bravo.id } });
    expect(alphaCalls).toHaveLength(1);
    expect(bravoCalls).toHaveLength(0);
    const messages = await prisma.smsMessage.findMany({ where: { businessId: alpha.id } });
    expect(messages).toHaveLength(1);
    expect(messages[0]?.direction).toBe("outbound");
    expect(messages[0]?.status).toBe("demo");
    expect(messages[0]?.body).toContain("A Electric");
  });

  it("does not create a second callback or text for the same CallSid", async () => {
    await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    const fields = { From: "+15125557777", To: "+15125551001", CallSid: "CA_dup", CallStatus: "ringing" };
    await voiceRoute(formRequest("/api/webhooks/twilio/voice", fields));
    await voiceRoute(formRequest("/api/webhooks/twilio/voice", fields));
    expect(await prisma.callback.count()).toBe(1);
    expect(await prisma.smsMessage.count()).toBe(1);
  });

  it("rejects an unknown number and a missing CallSid", async () => {
    await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    const unknown = await voiceRoute(
      formRequest("/api/webhooks/twilio/voice", {
        From: "+15125557777",
        To: "+15125559999",
        CallSid: "CA_unknown",
      }),
    );
    expect(unknown.status).toBe(404);
    expect(await prisma.callback.count()).toBe(0);
    const missing = await voiceRoute(
      formRequest("/api/webhooks/twilio/voice", { From: "+15125557777", To: "+15125551001" }),
    );
    expect(missing.status).toBe(400);
  });

  it("requires a valid Twilio signature when the auth token is set", async () => {
    await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    const previous = process.env.TWILIO_AUTH_TOKEN;
    process.env.TWILIO_AUTH_TOKEN = "test-auth-token";
    const fields = { From: "+15125557777", To: "+15125551001", CallSid: "CA_signed", CallStatus: "ringing" };
    try {
      const rejected = await voiceRoute(formRequest("/api/webhooks/twilio/voice", fields));
      expect(rejected.status).toBe(403);
      expect(await prisma.callback.count()).toBe(0);

      const url = "http://localhost:3000/api/webhooks/twilio/voice";
      const signature = twilio.getExpectedTwilioSignature("test-auth-token", url, fields);
      const accepted = await voiceRoute(
        formRequest("/api/webhooks/twilio/voice", fields, { "x-twilio-signature": signature }),
      );
      expect(accepted.status).toBe(200);
      expect(await prisma.callback.count()).toBe(1);
    } finally {
      if (previous === undefined) delete process.env.TWILIO_AUTH_TOKEN;
      else process.env.TWILIO_AUTH_TOKEN = previous;
    }
  });
});

describe("recording and transcription", () => {
  it("attaches the recording and raises urgency from the transcript", async () => {
    const shop = await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    await voiceRoute(
      formRequest("/api/webhooks/twilio/voice", {
        From: "+15125557777",
        To: "+15125551001",
        CallSid: "CA_record",
      }),
    );
    const recorded = await recordingRoute(
      formRequest("/api/webhooks/twilio/recording", {
        CallSid: "CA_record",
        RecordingUrl: "https://api.twilio.com/recording.mp3",
        RecordingStatus: "completed",
      }),
    );
    expect(recorded.status).toBe(204);
    const transcribed = await transcriptionRoute(
      formRequest("/api/webhooks/twilio/transcription", {
        CallSid: "CA_record",
        TranscriptionText: "I smell smoke in the panel",
        TranscriptionStatus: "completed",
        RecordingUrl: "https://api.twilio.com/recording.mp3",
      }),
    );
    expect(transcribed.status).toBe(204);
    const callback = await prisma.callback.findFirstOrThrow({ where: { businessId: shop.id } });
    expect(callback.voicemailUrl).toBe("https://api.twilio.com/recording.mp3");
    expect(callback.transcription).toContain("smoke");
    expect(callback.urgency).toBe("emergency");
  });
});

describe("sms webhook", () => {
  it("files the reply on that business's open callback only", async () => {
    const alpha = await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    const bravo = await createShop({ name: "B Plumbing", twilioNumber: "+15125551002" });
    await voiceRoute(
      formRequest("/api/webhooks/twilio/voice", {
        From: "+15125557777",
        To: "+15125551001",
        CallSid: "CA_sms",
      }),
    );
    const reply = await smsRoute(
      formRequest("/api/webhooks/twilio/sms", {
        From: "+15125557777",
        To: "+15125551001",
        Body: "The breaker still will not reset",
        MessageSid: "SM_reply_1",
      }),
    );
    expect(reply.status).toBe(200);
    const xml = await reply.text();
    expect(xml).toContain("<Response");
    const alphaMessages = await prisma.smsMessage.findMany({
      where: { businessId: alpha.id },
      orderBy: { createdAt: "asc" },
    });
    expect(alphaMessages.map((message) => message.direction)).toEqual(["outbound", "inbound"]);
    expect(alphaMessages[1]?.body).toContain("breaker");
    expect(await prisma.callback.count({ where: { businessId: alpha.id } })).toBe(1);

    const other = await smsRoute(
      formRequest("/api/webhooks/twilio/sms", {
        From: "+15125557777",
        To: "+15125551002",
        Body: "This is a different shop",
        MessageSid: "SM_other",
      }),
    );
    expect(other.status).toBe(200);
    const bravoCalls = await prisma.callback.findMany({ where: { businessId: bravo.id } });
    expect(bravoCalls).toHaveLength(1);
    const leaked = await prisma.smsMessage.findMany({
      where: { businessId: alpha.id, body: { contains: "different shop" } },
    });
    expect(leaked).toHaveLength(0);
  });
});

describe("queue status", () => {
  it("drops a called-back lead from the open list and blocks the other shop", async () => {
    const alpha = await createShop({ name: "A Electric", twilioNumber: "+15125551001" });
    const bravo = await createShop({ name: "B Plumbing", twilioNumber: "+15125551002" });
    const callback = await captureMissedCall({
      businessId: alpha.id,
      from: "+15125556666",
      callSid: "CA_status",
      transcription: "Need a quote",
      demoSend: true,
    });
    expect(await listQueue(bravo.id, "open")).toHaveLength(0);
    await expect(setCallbackStatus(bravo.id, callback.id, "called_back")).rejects.toThrow(/Not found/);
    await setCallbackStatus(alpha.id, callback.id, "called_back");
    expect(await listQueue(alpha.id, "open")).toHaveLength(0);
    expect(await listQueue(alpha.id, "done")).toHaveLength(1);
  });

  it("logs a simulated text even if Twilio credentials are present", async () => {
    const shop = await createShop({ name: "A Electric" });
    process.env.TWILIO_ACCOUNT_SID = "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";
    process.env.TWILIO_AUTH_TOKEN = "fake-token";
    try {
      const callback = await captureMissedCall({
        businessId: shop.id,
        from: "512-555-0144",
        callSid: "CA_demo_send",
        transcription: "hot smell behind the stove",
        demoSend: true,
      });
      const message = await prisma.smsMessage.findFirstOrThrow({ where: { callbackId: callback.id } });
      expect(message.status).toBe("demo");
      expect(callback.urgency).toBe("emergency");
    } finally {
      delete process.env.TWILIO_ACCOUNT_SID;
      delete process.env.TWILIO_AUTH_TOKEN;
    }
  });
});

describe("reminder cron", () => {
  it("rejects a bad secret and reminds only the shop with an overdue callback", async () => {
    const alpha = await createShop({ name: "A Electric", twilioNumber: "+15125551001", threshold: 45 });
    const bravo = await createShop({ name: "B Plumbing", twilioNumber: "+15125551002", threshold: 45 });
    await captureMissedCall({
      businessId: alpha.id,
      from: "+15125551111",
      calledAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      callSid: "CA_old",
      demoSend: true,
    });
    await captureMissedCall({
      businessId: bravo.id,
      from: "+15125552222",
      calledAt: new Date(Date.now() - 5 * 60 * 1000),
      callSid: "CA_new",
      demoSend: true,
    });
    const denied = await cronRoute(new Request("http://localhost:3000/api/cron/reminders"));
    expect(denied.status).toBe(401);
    const allowed = await cronRoute(
      new Request("http://localhost:3000/api/cron/reminders", {
        headers: { authorization: "Bearer test-cron" },
      }),
    );
    expect(allowed.status).toBe(200);
    const body = (await allowed.json()) as { reminded: number };
    expect(body.reminded).toBe(1);
    expect(await prisma.notification.count({ where: { businessId: alpha.id, channel: "in_app" } })).toBe(1);
    expect(await prisma.notification.count({ where: { businessId: bravo.id, channel: "in_app" } })).toBe(0);
    const again = await cronRoute(
      new Request("http://localhost:3000/api/cron/reminders", {
        headers: { authorization: "Bearer test-cron" },
      }),
    );
    const second = (await again.json()) as { reminded: number };
    expect(second.reminded).toBe(0);
  });
});
