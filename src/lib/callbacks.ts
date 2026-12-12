import {
  higherUrgency,
  isStatus,
  isUrgency,
  type CallbackStatus,
} from "./constants";
import { findClientByPhone } from "./clients";
import { prisma } from "./db";
import { formatPhone, normalizePhone, phoneKey } from "./phones";
import { compareOpenCallbacks } from "./sort";
import { renderTemplate } from "./template";
import { deliverSms } from "./twilio";
import { inferUrgency } from "./urgency";

export class TenantError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "TenantError";
  }
}

const callbackInclude = {
  client: true,
  messages: {
    where: { direction: "inbound" },
    orderBy: { createdAt: "desc" as const },
    take: 1,
  },
};

export type QueueGroup = "open" | "snoozed" | "scheduled" | "done";

export function parseGroup(value: string | undefined): QueueGroup {
  if (value === "snoozed" || value === "scheduled" || value === "done") return value;
  return "open";
}

function uniqueError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002";
}

export async function businessForNumber(rawTo: string) {
  const twilioNumber = normalizePhone(rawTo);
  if (!isTenDigit(twilioNumber)) return null;
  return prisma.business.findUnique({ where: { twilioNumber } });
}

function isTenDigit(value: string) {
  return phoneKey(value).length === 10;
}

export async function captureMissedCall(input: {
  businessId: string;
  from: string;
  callSid?: string | null;
  recordingUrl?: string;
  transcription?: string;
  calledAt?: Date;
  source?: string;
  demoSend?: boolean;
  skipAutoText?: boolean;
  urgency?: string;
}) {
  const business = await prisma.business.findUnique({ where: { id: input.businessId } });
  if (!business) throw new TenantError("Business not found");
  const callerNumber = normalizePhone(input.from);
  const callerKey = phoneKey(callerNumber);
  if (callerKey.length !== 10) throw new Error("Caller number is not valid");

  if (input.callSid) {
    const existing = await prisma.callback.findFirst({
      where: { businessId: business.id, callSid: input.callSid },
    });
    if (existing) {
      if (!input.skipAutoText && !existing.autoTextSentAt && !existing.autoTextError) {
        const outbound = await prisma.smsMessage.count({
          where: { callbackId: existing.id, direction: "outbound" },
        });
        if (outbound === 0) await sendAutoText(business, existing, input.demoSend === true);
      }
      return prisma.callback.findUniqueOrThrow({ where: { id: existing.id } });
    }
  }

  const client = await findClientByPhone(business.id, callerNumber);
  const transcription = (input.transcription ?? "").trim().slice(0, 4000);
  const urgency =
    input.urgency && isUrgency(input.urgency) ? input.urgency : inferUrgency(transcription);
  const recordingUrl = safeRecording(input.recordingUrl ?? "");

  let created;
  try {
    created = await prisma.callback.create({
      data: {
        businessId: business.id,
        clientId: client?.id,
        callerNumber,
        callerKey,
        callerName: client?.name ?? "",
        callSid: input.callSid || null,
        calledAt: input.calledAt ?? new Date(),
        voicemailUrl: recordingUrl,
        transcription,
        urgency,
        status: "new",
        source: input.source ?? "voice",
      },
    });
  } catch (error) {
    if (uniqueError(error) && input.callSid) {
      const existing = await prisma.callback.findFirst({
        where: { businessId: business.id, callSid: input.callSid },
      });
      if (existing) return existing;
    }
    throw error;
  }

  if (!input.skipAutoText) {
    await sendAutoText(business, created, input.demoSend === true);
  }
  return prisma.callback.findUniqueOrThrow({ where: { id: created.id } });
}

async function sendAutoText(
  business: { id: string; name: string; twilioNumber: string | null; smsTemplate: string },
  callback: { id: string; callerNumber: string },
  demoSend: boolean,
) {
  const body = renderTemplate(business.smsTemplate, business.name);
  const result = await deliverSms({
    to: callback.callerNumber,
    from: business.twilioNumber,
    body,
    demoSend,
  });
  await prisma.smsMessage.create({
    data: {
      businessId: business.id,
      callbackId: callback.id,
      direction: "outbound",
      body,
      fromNumber: business.twilioNumber ?? "",
      toNumber: callback.callerNumber,
      twilioSid: result.sid || null,
      status: result.status,
    },
  });
  await prisma.callback.update({
    where: { id: callback.id },
    data: {
      autoTextBody: body,
      autoTextSentAt: result.status === "failed" ? null : new Date(),
      autoTextError: result.error,
    },
  });
}

function safeRecording(value: string) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export async function attachRecording(callSid: string, recordingUrl: string) {
  const callback = await prisma.callback.findFirst({ where: { callSid } });
  if (!callback) return null;
  const safe = safeRecording(recordingUrl);
  if (!safe) return callback;
  return prisma.callback.update({ where: { id: callback.id }, data: { voicemailUrl: safe } });
}

export async function attachTranscription(callSid: string, transcription: string, recordingUrl?: string) {
  const callback = await prisma.callback.findFirst({ where: { callSid } });
  if (!callback) return null;
  const text = transcription.trim().slice(0, 4000);
  const urgency = text ? higherUrgency(callback.urgency, inferUrgency(text)) : callback.urgency;
  const safe = recordingUrl ? safeRecording(recordingUrl) : "";
  return prisma.callback.update({
    where: { id: callback.id },
    data: {
      transcription: text || callback.transcription,
      urgency,
      voicemailUrl: safe && !callback.voicemailUrl ? safe : callback.voicemailUrl,
    },
  });
}

export async function captureInboundSms(input: {
  businessId: string;
  from: string;
  to?: string;
  body: string;
  messageSid?: string | null;
}) {
  const body = input.body.trim().slice(0, 1600);
  if (!body) throw new Error("Empty message");
  const callerNumber = normalizePhone(input.from);
  const callerKey = phoneKey(callerNumber);
  if (callerKey.length !== 10) throw new Error("Caller number is not valid");

  if (input.messageSid) {
    const existing = await prisma.smsMessage.findUnique({ where: { twilioSid: input.messageSid } });
    if (existing) {
      if (existing.businessId !== input.businessId) throw new TenantError();
      return existing;
    }
  }

  let callback = await prisma.callback.findFirst({
    where: {
      businessId: input.businessId,
      callerKey,
      status: { notIn: ["closed", "lost"] },
    },
    orderBy: [{ calledAt: "desc" }, { createdAt: "desc" }],
  });

  if (!callback) {
    callback = await captureMissedCall({
      businessId: input.businessId,
      from: callerNumber,
      transcription: body,
      source: "sms",
      skipAutoText: true,
      callSid: input.messageSid ? `sms_${input.messageSid}` : null,
    });
  }

  const urgency = higherUrgency(callback.urgency, inferUrgency(body));
  if (urgency !== callback.urgency) {
    await prisma.callback.update({ where: { id: callback.id }, data: { urgency } });
  }

  return prisma.smsMessage.create({
    data: {
      businessId: input.businessId,
      callbackId: callback.id,
      direction: "inbound",
      body,
      fromNumber: callerNumber,
      toNumber: input.to ? normalizePhone(input.to) : "",
      twilioSid: input.messageSid || null,
      status: "received",
    },
  });
}

export async function listQueue(businessId: string, group: QueueGroup, now = new Date()) {
  const where =
    group === "open"
      ? { businessId, status: "new", OR: [{ snoozeUntil: null }, { snoozeUntil: { lte: now } }] }
      : group === "snoozed"
        ? { businessId, status: "new", snoozeUntil: { gt: now } }
        : group === "scheduled"
          ? { businessId, status: "scheduled" }
          : { businessId, status: { in: ["called_back", "closed", "lost"] } };

  const rows = await prisma.callback.findMany({ where, include: callbackInclude });
  if (group === "open") return rows.sort(compareOpenCallbacks);
  return rows.sort((a, b) => b.calledAt.getTime() - a.calledAt.getTime());
}

export async function countOpen(businessId: string, now = new Date()) {
  return prisma.callback.count({
    where: {
      businessId,
      status: "new",
      OR: [{ snoozeUntil: null }, { snoozeUntil: { lte: now } }],
    },
  });
}

export async function getCallback(businessId: string, id: string) {
  return prisma.callback.findFirst({
    where: { id, businessId },
    include: {
      client: true,
      business: true,
      messages: { orderBy: { createdAt: "asc" } },
      notes: { orderBy: { createdAt: "desc" } },
      notifications: { where: { channel: "sms" }, orderBy: { createdAt: "desc" }, take: 3 },
      appointments: { orderBy: { startsAt: "asc" } },
    },
  });
}

async function owned(businessId: string, id: string) {
  const callback = await prisma.callback.findFirst({ where: { id, businessId } });
  if (!callback) throw new TenantError();
  return callback;
}

export async function setCallbackStatus(businessId: string, id: string, status: string) {
  if (!isStatus(status)) throw new Error("Unknown status");
  const callback = await owned(businessId, id);
  return prisma.callback.update({
    where: { id: callback.id },
    data: { status, snoozeUntil: null },
  });
}

export async function snoozeCallback(businessId: string, id: string, until: Date) {
  const callback = await owned(businessId, id);
  return prisma.callback.update({
    where: { id: callback.id },
    data: { snoozeUntil: until, status: "new" },
  });
}

export async function setCallbackUrgency(businessId: string, id: string, urgency: string) {
  if (!isUrgency(urgency)) throw new Error("Unknown urgency");
  const callback = await owned(businessId, id);
  return prisma.callback.update({ where: { id: callback.id }, data: { urgency } });
}

export async function addCallbackNote(businessId: string, id: string, body: string) {
  const callback = await owned(businessId, id);
  const text = body.trim().slice(0, 2000);
  if (!text) throw new Error("Write a note first.");
  return prisma.note.create({
    data: { businessId, callbackId: callback.id, clientId: callback.clientId, body: text },
  });
}

export async function sendCallbackReply(businessId: string, id: string, body: string, demoSend = false) {
  const callback = await prisma.callback.findFirst({
    where: { id, businessId },
    include: { business: true },
  });
  if (!callback) throw new TenantError();
  const text = body.trim().slice(0, 480);
  if (!text) throw new Error("Write a message first.");
  const result = await deliverSms({
    to: callback.callerNumber,
    from: callback.business.twilioNumber,
    body: text,
    demoSend,
  });
  return prisma.smsMessage.create({
    data: {
      businessId,
      callbackId: callback.id,
      direction: "outbound",
      body: text,
      fromNumber: callback.business.twilioNumber ?? "",
      toNumber: callback.callerNumber,
      twilioSid: result.sid || null,
      status: result.status,
    },
  });
}

export async function scheduleCallback(
  businessId: string,
  id: string,
  input: { title: string; startsAt: Date; address?: string },
) {
  const callback = await prisma.callback.findFirst({
    where: { id, businessId },
    include: { client: true },
  });
  if (!callback) throw new TenantError();
  const who = callback.client?.name || callback.callerName || formatPhone(callback.callerNumber);
  const appointment = await prisma.appointment.create({
    data: {
      businessId,
      clientId: callback.clientId,
      callbackId: callback.id,
      title: input.title.trim().slice(0, 120) || `Callback — ${who}`,
      address: (input.address ?? callback.client?.address ?? "").slice(0, 200),
      startsAt: input.startsAt,
      status: "scheduled",
    },
  });
  await prisma.callback.update({
    where: { id: callback.id },
    data: { status: "scheduled", snoozeUntil: null },
  });
  return appointment;
}

export async function linkCallerToClient(
  businessId: string,
  callbackId: string,
  input: { name: string; address: string },
) {
  const callback = await owned(businessId, callbackId);
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Enter the customer's name.");
  let client = await findClientByPhone(businessId, callback.callerNumber);
  if (!client) {
    client = await prisma.client.create({
      data: {
        businessId,
        name,
        phone: callback.callerNumber,
        phoneKey: callback.callerKey,
        address: input.address.trim().slice(0, 200),
      },
    });
  }
  await prisma.callback.updateMany({
    where: { businessId, callerKey: callback.callerKey, clientId: null },
    data: { clientId: client.id, callerName: client.name },
  });
  return client;
}

export function callerLabel(callback: {
  callerName: string;
  callerNumber: string;
  client?: { name: string } | null;
}) {
  return callback.client?.name || callback.callerName || "Unknown caller";
}

export function previewText(callback: { transcription: string; messages: { body: string }[] }) {
  return callback.messages[0]?.body || callback.transcription || "No message left";
}

export type { CallbackStatus };
