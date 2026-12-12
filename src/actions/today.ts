"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { markNotificationRead } from "@/lib/reminders";
import { requireOnboarded } from "@/lib/session";
import { parseZonedDateTime } from "@/lib/time";
import { updateClient } from "@/lib/clients";

export async function toggleTodo(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  const row = await prisma.todo.findFirst({ where: { id, businessId: current.user.businessId } });
  if (!row) return;
  await prisma.todo.update({
    where: { id: row.id },
    data: { doneAt: row.doneAt ? null : new Date() },
  });
  revalidatePath("/today");
}

export async function addTodo(formData: FormData) {
  const current = await requireOnboarded();
  const title = String(formData.get("title") ?? "").trim().slice(0, 160);
  if (!title) return;
  const rawDue = String(formData.get("due") ?? "");
  const dueAt = rawDue ? parseZonedDateTime(`${rawDue}T12:00`, current.user.business.timezone) : null;
  await prisma.todo.create({ data: { businessId: current.user.businessId, title, dueAt } });
  revalidatePath("/today");
}

export async function toggleAppointment(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  const row = await prisma.appointment.findFirst({ where: { id, businessId: current.user.businessId } });
  if (!row) return;
  await prisma.appointment.update({
    where: { id: row.id },
    data: { status: row.status === "done" ? "scheduled" : "done" },
  });
  revalidatePath("/today");
}

export async function dismissNotification(formData: FormData) {
  const current = await requireOnboarded();
  await markNotificationRead(current.user.businessId, String(formData.get("id") ?? ""));
  revalidatePath("/today");
}

export async function saveClient(formData: FormData) {
  const current = await requireOnboarded();
  const id = String(formData.get("id") ?? "");
  const client = await updateClient(current.user.businessId, id, {
    name: String(formData.get("name") ?? ""),
    address: String(formData.get("address") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!client) return;
  revalidatePath(`/clients/${client.id}`);
  revalidatePath("/clients");
  revalidatePath("/queue");
}
