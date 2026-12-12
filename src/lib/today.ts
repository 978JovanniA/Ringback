import { listQueue } from "./callbacks";
import { prisma } from "./db";
import { zonedDayRange } from "./time";

export async function todayBoard(businessId: string, timeZone: string, now = new Date()) {
  const { start, end } = zonedDayRange(timeZone, now);
  const [callbacks, snoozed, appointments, todos, notifications] = await Promise.all([
    listQueue(businessId, "open", now),
    prisma.callback.findMany({
      where: { businessId, status: "new", snoozeUntil: { gt: now, lt: end } },
      include: {
        client: true,
        messages: { where: { direction: "inbound" }, orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { snoozeUntil: "asc" },
    }),
    prisma.appointment.findMany({
      where: { businessId, startsAt: { gte: start, lt: end }, status: { not: "cancelled" } },
      include: { client: true },
      orderBy: { startsAt: "asc" },
    }),
    prisma.todo.findMany({
      where: { businessId, doneAt: null, OR: [{ dueAt: null }, { dueAt: { lt: end } }] },
      orderBy: { dueAt: "asc" },
    }),
    prisma.notification.findMany({
      where: { businessId, channel: "in_app", readAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  return { callbacks, snoozed, appointments, todos, notifications };
}
