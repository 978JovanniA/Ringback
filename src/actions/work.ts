"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addCallbackNote,
  captureInboundSms,
  captureMissedCall,
  linkCallerToClient,
  scheduleCallback,
  sendCallbackReply,
  setCallbackStatus,
  setCallbackUrgency,
  snoozeCallback,
  TenantError,
} from "@/lib/callbacks";
import { createClient } from "@/lib/clients";
import { isDemoMode } from "@/lib/env";
import { SIM_PRESETS } from "@/lib/presets";
import { requireOnboarded } from "@/lib/session";
import { parseZonedDateTime, tomorrowMorning } from "@/lib/time";

function refresh(id?: string, clientId?: string | null) {
  revalidatePath("/today");
  revalidatePath("/queue");
  revalidatePath("/clients");
  if (id) revalidatePath(`/queue/${id}`);
  if (clientId) revalidatePath(`/clients/${clientId}`);
}

function bail(error: unknown): never {
  if (error instanceof TenantError) redirect("/queue");
  throw error;
}

export async function markCalledBack(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  try {
    const row = await setCallbackStatus(current.user.businessId, id, "called_back");
    refresh(row.id, row.clientId);
  } catch (error) {
    bail(error);
  }
}

export async function setStatus(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  try {
    const row = await setCallbackStatus(current.user.businessId, id, status);
    refresh(row.id, row.clientId);
  } catch (error) {
    bail(error);
  }
}

export async function snooze(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  const preset = String(formData.get("preset") ?? "");
  const now = Date.now();
  const until =
    preset === "30"
      ? new Date(now + 30 * 60_000)
      : preset === "60"
        ? new Date(now + 60 * 60_000)
        : preset === "180"
          ? new Date(now + 3 * 60 * 60_000)
          : preset === "tomorrow"
            ? tomorrowMorning(current.user.business.timezone)
            : null;
  if (!until) return;
  try {
    const row = await snoozeCallback(current.user.businessId, id, until);
    refresh(row.id, row.clientId);
  } catch (error) {
    bail(error);
  }
}

export async function saveNote(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  try {
    await addCallbackNote(current.user.businessId, id, String(formData.get("body") ?? ""));
    refresh(id);
  } catch (error) {
    bail(error);
  }
}

export async function sendReply(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  const demoSend = !process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN;
  try {
    await sendCallbackReply(current.user.businessId, id, String(formData.get("body") ?? ""), demoSend && isDemoMode());
    refresh(id);
  } catch (error) {
    bail(error);
  }
}

export async function scheduleJob(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  const startsAt = parseZonedDateTime(String(formData.get("when") ?? ""), current.user.business.timezone);
  if (!startsAt) redirect(`/queue/${id}`);
  try {
    const appointment = await scheduleCallback(current.user.businessId, id, {
      title: String(formData.get("title") ?? ""),
      startsAt,
    });
    refresh(id, appointment.clientId);
  } catch (error) {
    bail(error);
  }
}

export async function saveCaller(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  try {
    const client = await linkCallerToClient(current.user.businessId, id, {
      name: String(formData.get("name") ?? ""),
      address: String(formData.get("address") ?? ""),
    });
    refresh(id, client.id);
  } catch (error) {
    bail(error);
  }
}

export async function changeUrgency(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  try {
    const row = await setCallbackUrgency(current.user.businessId, id, String(formData.get("urgency") ?? ""));
    refresh(row.id, row.clientId);
  } catch (error) {
    bail(error);
  }
}

export async function simulateMissedCall(formData: FormData) {
  const current = await requireOnboarded();
  const allowed = current.user.business.isDemo || isDemoMode();
  if (!allowed) redirect("/queue");
  const preset = SIM_PRESETS.find((item) => item.id === formData.get("preset"));
  const phone = preset?.phone ?? String(formData.get("phone") ?? "");
  const transcription = preset?.transcription ?? String(formData.get("transcription") ?? "");
  const name = preset?.name ?? String(formData.get("name") ?? "");
  const reply = preset?.reply ?? String(formData.get("reply") ?? "");
  const address = preset?.address ?? "";
  if (name) {
    try {
      await createClient(current.user.businessId, { name, phone, address });
    } catch {
      // The number may already be a client. Matching still works.
    }
  }
  const callback = await captureMissedCall({
    businessId: current.user.businessId,
    from: phone,
    transcription,
    source: "simulate",
    demoSend: true,
    callSid: `sim_${crypto.randomUUID()}`,
  });
  if (reply.trim()) {
    await captureInboundSms({
      businessId: current.user.businessId,
      from: phone,
      to: current.user.business.twilioNumber ?? "",
      body: reply,
      messageSid: `sim_sms_${crypto.randomUUID()}`,
    });
  }
  refresh(callback.id, callback.clientId);
  redirect(`/queue/${callback.id}`);
}

export async function createCustomer(formData: FormData) {
  const current = await requireOnboarded();
  let clientId = "";
  try {
    const client = await createClient(current.user.businessId, {
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      address: String(formData.get("address") ?? ""),
      notes: String(formData.get("notes") ?? ""),
    });
    clientId = client.id;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save";
    redirect(`/clients/new?error=${encodeURIComponent(message)}`);
  }
  refresh(undefined, clientId);
  redirect(`/clients/${clientId}`);
}
