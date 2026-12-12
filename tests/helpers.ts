import { prisma } from "../src/lib/db";
import { normalizePhone } from "../src/lib/phones";

export async function resetDb() {
  await prisma.notification.deleteMany();
  await prisma.smsMessage.deleteMany();
  await prisma.note.deleteMany();
  await prisma.todo.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.callback.deleteMany();
  await prisma.session.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.user.deleteMany();
  await prisma.client.deleteMany();
  await prisma.business.deleteMany();
}

let sequence = 0;

export async function createShop(options: {
  name: string;
  twilioNumber?: string | null;
  threshold?: number;
  phone?: string;
}) {
  sequence += 1;
  return prisma.business.create({
    data: {
      name: options.name,
      trade: "electrician",
      twilioNumber: options.twilioNumber ? normalizePhone(options.twilioNumber) : null,
      smsTemplate: "Sorry we missed you — this is {business}. We will call you back shortly.",
      reminderThresholdMinutes: options.threshold ?? 45,
      timezone: "America/Chicago",
      onboardingComplete: true,
      subscription: { create: { plan: "trial", status: "trialing" } },
      users: {
        create: {
          name: "Owner",
          email: `owner-${sequence}-${Math.random().toString(16).slice(2)}@example.test`,
          phone: normalizePhone(options.phone ?? "5125550198"),
          passwordHash: "x",
          role: "owner",
        },
      },
    },
    include: { users: true, subscription: true },
  });
}

export function formRequest(pathname: string, fields: Record<string, string>, headers: Record<string, string> = {}) {
  return new Request(`http://localhost:3000${pathname}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
    body: new URLSearchParams(fields),
  });
}
