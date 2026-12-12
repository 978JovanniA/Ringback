import { prisma } from "./db";
import { formatPhone } from "./phones";
import { formatWait } from "./time";
import { deliverSms } from "./twilio";

export async function runReminders(now = new Date(), onlyBusinessId?: string, demoSend = false) {
  const businesses = await prisma.business.findMany({
    where: onlyBusinessId ? { id: onlyBusinessId } : undefined,
    include: { users: { where: { role: "owner" }, take: 1 } },
  });
  let reminded = 0;
  for (const business of businesses) {
    const cutoff = new Date(now.getTime() - business.reminderThresholdMinutes * 60_000);
    const due = await prisma.callback.findMany({
      where: {
        businessId: business.id,
        status: "new",
        calledAt: { lte: cutoff },
        AND: [
          { OR: [{ snoozeUntil: null }, { snoozeUntil: { lte: now } }] },
          { OR: [{ lastReminderAt: null }, { lastReminderAt: { lte: cutoff } }] },
        ],
      },
    });
    const owner = business.users[0];
    for (const callback of due) {
      const wait = formatWait(callback.calledAt, now);
      const phone = formatPhone(callback.callerNumber);
      const appBody = callback.callerName
        ? `${callback.callerName} has been waiting ${wait}. Call ${phone}.`
        : `Unknown caller ${phone} has been waiting ${wait}.`;
      const smsBody = `${business.name || "Ringback"}: ${appBody}`;
      await prisma.notification.updateMany({
        where: { businessId: business.id, callbackId: callback.id, channel: "in_app", readAt: null },
        data: { readAt: now },
      });
      await prisma.notification.create({
        data: { businessId: business.id, callbackId: callback.id, body: appBody, channel: "in_app" },
      });
      if (owner?.phone && business.twilioNumber) {
        const sent = await deliverSms({
          to: owner.phone,
          from: business.twilioNumber,
          body: smsBody,
          demoSend,
        });
        await prisma.notification.create({
          data: {
            businessId: business.id,
            callbackId: callback.id,
            body: sent.status === "failed" ? `${smsBody} (${sent.error})` : smsBody,
            channel: "sms",
            readAt: new Date(),
          },
        });
      }
      await prisma.callback.update({ where: { id: callback.id }, data: { lastReminderAt: now } });
      reminded += 1;
    }
  }
  return { reminded };
}

export async function markNotificationRead(businessId: string, id: string) {
  const row = await prisma.notification.findFirst({ where: { id, businessId, channel: "in_app" } });
  if (!row) return null;
  return prisma.notification.update({ where: { id: row.id }, data: { readAt: new Date() } });
}

export async function markCallbackNotificationsRead(businessId: string, callbackId: string) {
  await prisma.notification.updateMany({
    where: { businessId, callbackId, channel: "in_app", readAt: null },
    data: { readAt: new Date() },
  });
}
