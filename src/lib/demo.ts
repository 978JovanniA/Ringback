import crypto from "node:crypto";
import { DEFAULT_TEMPLATE, DEMO_EMAIL, DEMO_PASSWORD, DEMO_TWILIO_NUMBER } from "./constants";
import { captureInboundSms, captureMissedCall } from "./callbacks";
import { prisma } from "./db";
import { isDemoMode } from "./env";
import { hashPassword } from "./password";
import { normalizePhone, phoneKey } from "./phones";
import { runReminders } from "./reminders";
import { zonedDayRange, zonedParts, zonedTimeToUtc } from "./time";

const ZONE = "America/Chicago";

const PEOPLE = [
  {
    name: "Dana Ruiz",
    phone: "512-555-0121",
    address: "814 W Annie St, Austin, TX",
    notes: "Text first if she does not pick up. Dog in the backyard.",
  },
  {
    name: "James Ortiz",
    phone: "512-555-0174",
    address: "8807 Mesa Dr, Austin, TX",
    notes: "Tesla wall connector. Garage panel is already full.",
  },
  {
    name: "Derek Lang",
    phone: "512-555-0166",
    address: "4501 S Congress Ave, Austin, TX",
    notes: "",
  },
  {
    name: "Helen Brooks",
    phone: "512-555-0133",
    address: "19 Oak Hollow, Cedar Park, TX",
    notes: "Kitchen remodel. Permit is already pulled.",
  },
  {
    name: "Luis Garcia",
    phone: "737-555-0118",
    address: "2208 E 12th St, Austin, TX",
    notes: "",
  },
  {
    name: "Maria Chen",
    phone: "512-555-0155",
    address: "601 W Mary St, Austin, TX",
    notes: "Paid invoice 1044.",
  },
  {
    name: "Sarah Nguyen",
    phone: "512-555-0191",
    address: "1402 E 12th St, Austin, TX",
    notes: "Wants a 200 amp panel before they list the house.",
  },
  {
    name: "Tom Alvarez",
    phone: "512-555-0188",
    address: "900 S Lamar Blvd #4B, Austin, TX",
    notes: "Property manager. Gate code 1908.",
  },
];

async function wipeBusinessData(businessId: string) {
  await prisma.notification.deleteMany({ where: { businessId } });
  await prisma.smsMessage.deleteMany({ where: { businessId } });
  await prisma.note.deleteMany({ where: { businessId } });
  await prisma.todo.deleteMany({ where: { businessId } });
  await prisma.appointment.deleteMany({ where: { businessId } });
  await prisma.callback.deleteMany({ where: { businessId } });
  await prisma.client.deleteMany({ where: { businessId } });
}

export async function seedDemoContent(businessId: string) {
  const now = new Date();
  const clients = new Map<string, { id: string; name: string; address: string }>();
  for (const person of PEOPLE) {
    const phone = normalizePhone(person.phone);
    const client = await prisma.client.create({
      data: {
        businessId,
        name: person.name,
        phone,
        phoneKey: phoneKey(phone),
        address: person.address,
        notes: person.notes,
      },
    });
    clients.set(person.name, client);
  }

  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

  const dana = await captureMissedCall({
    businessId,
    from: "512-555-0121",
    callSid: `seed_${crypto.randomUUID()}`,
    calledAt: ago(18),
    source: "voice",
    demoSend: true,
    transcription:
      "Hi, this is Dana Ruiz at 814 West Annie. The breaker for the kitchen keeps tripping and there is a hot smell behind the stove. I shut it off. Please call me.",
  });
  await captureInboundSms({
    businessId,
    from: "512-555-0121",
    to: DEMO_TWILIO_NUMBER,
    body: "Still smells hot. Are you able to come out today?",
    messageSid: `seed_sms_${crypto.randomUUID()}`,
  });

  await captureMissedCall({
    businessId,
    from: "512-555-0174",
    callSid: `seed_${crypto.randomUUID()}`,
    calledAt: ago(74),
    source: "voice",
    demoSend: true,
    transcription:
      "James Ortiz. You came by Tuesday about the charger in the garage. Can you call me today? We are ready to schedule if the price works.",
  });

  await captureMissedCall({
    businessId,
    from: "512-555-0109",
    callSid: `seed_${crypto.randomUUID()}`,
    calledAt: ago(180),
    source: "voice",
    demoSend: true,
    transcription:
      "This is Carla Voss with Brookside Realty. The house on Barton Hills Drive failed inspection — open junction box in the attic and a missing GFCI in the kitchen. Buyers need it done before Friday.",
  });

  const derek = await captureMissedCall({
    businessId,
    from: "512-555-0166",
    callSid: `seed_${crypto.randomUUID()}`,
    calledAt: ago(300),
    source: "voice",
    demoSend: true,
    transcription: "Need a ceiling fan swapped in the bedroom. The dimmer does not work either.",
  });
  await prisma.callback.update({ where: { id: derek.id }, data: { status: "called_back", snoozeUntil: null } });
  await prisma.note.create({
    data: {
      businessId,
      callbackId: derek.id,
      clientId: derek.clientId,
      body: "Quoted $340 for the fan and a new dimmer. He will confirm tonight.",
    },
  });

  const helen = await captureMissedCall({
    businessId,
    from: "512-555-0133",
    callSid: `seed_${crypto.randomUUID()}`,
    calledAt: ago(60 * 26),
    source: "voice",
    demoSend: true,
    transcription: "Helen Brooks. Can you walk the remodel tomorrow morning? We are ready for the rough-in.",
  });
  const parts = zonedParts(now, ZONE);
  const tomorrow = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  const helenStart = zonedTimeToUtc(ZONE, tomorrow.getUTCFullYear(), tomorrow.getUTCMonth() + 1, tomorrow.getUTCDate(), 8, 30);
  await prisma.callback.update({ where: { id: helen.id }, data: { status: "scheduled", snoozeUntil: null } });
  const helenClient = clients.get("Helen Brooks");
  await prisma.appointment.create({
    data: {
      businessId,
      clientId: helen.clientId,
      callbackId: helen.id,
      title: "Rough-in walkthrough",
      address: helenClient?.address ?? "",
      startsAt: helenStart,
      endsAt: new Date(helenStart.getTime() + 60 * 60_000),
      status: "scheduled",
    },
  });

  const luis = await captureMissedCall({
    businessId,
    from: "737-555-0118",
    callSid: `seed_${crypto.randomUUID()}`,
    calledAt: ago(120),
    source: "voice",
    demoSend: true,
    transcription: "Luis Garcia. The garbage disposal keeps tripping the GFCI under the sink. Not an emergency, just call when you can.",
  });
  await prisma.callback.update({
    where: { id: luis.id },
    data: { snoozeUntil: new Date(now.getTime() + 3 * 60 * 60_000) },
  });

  const maria = await captureMissedCall({
    businessId,
    from: "512-555-0155",
    callSid: `seed_${crypto.randomUUID()}`,
    calledAt: ago(60 * 24 * 6),
    source: "voice",
    demoSend: true,
    transcription: "Can you add smoke detectors in the hallway and bedrooms?",
  });
  await prisma.callback.update({ where: { id: maria.id }, data: { status: "closed", snoozeUntil: null } });
  await prisma.note.create({
    data: {
      businessId,
      callbackId: maria.id,
      clientId: maria.clientId,
      body: "Installed 6 interconnected smoke detectors. Invoice paid.",
    },
  });

  const today = zonedDayRange(ZONE, now);
  const morning = zonedTimeToUtc(ZONE, parts.year, parts.month, parts.day, 8, 0);
  const tom = clients.get("Tom Alvarez");
  await prisma.appointment.create({
    data: {
      businessId,
      clientId: tom?.id,
      title: "Half the lights out — unit 4B",
      address: tom?.address ?? "",
      startsAt: morning,
      endsAt: new Date(morning.getTime() + 90 * 60_000),
      status: morning.getTime() < now.getTime() - 30 * 60_000 ? "done" : "scheduled",
      notes: "Tenant says the back bedroom and hall are dark. Breaker is not tripped.",
    },
  });

  let upcoming = new Date(now.getTime() + 90 * 60_000);
  if (upcoming >= today.end) {
    upcoming = zonedTimeToUtc(ZONE, tomorrow.getUTCFullYear(), tomorrow.getUTCMonth() + 1, tomorrow.getUTCDate(), 9, 0);
  }
  const sarah = clients.get("Sarah Nguyen");
  if (upcoming < today.end) {
    await prisma.appointment.create({
      data: {
        businessId,
        clientId: sarah?.id,
        title: "Panel measure",
        address: sarah?.address ?? "",
        startsAt: upcoming,
        endsAt: new Date(upcoming.getTime() + 45 * 60_000),
        status: "scheduled",
      },
    });
  }

  const noon = zonedTimeToUtc(ZONE, parts.year, parts.month, parts.day, 12, 0);
  const tomorrowNoon = zonedTimeToUtc(
    ZONE,
    tomorrow.getUTCFullYear(),
    tomorrow.getUTCMonth() + 1,
    tomorrow.getUTCDate(),
    12,
    0,
  );
  await prisma.todo.createMany({
    data: [
      { businessId, title: "Price the Ortiz EV charger", dueAt: noon },
      { businessId, title: "Pick up breakers at the supply house", dueAt: noon },
      { businessId, title: "Text Helen the permit number", dueAt: tomorrowNoon },
    ],
  });

  await runReminders(now, businessId, true);
  return dana.id;
}

export async function createDemoBusiness() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const business = await prisma.business.create({
    data: {
      name: "Hart Electric",
      trade: "electrician",
      twilioNumber: DEMO_TWILIO_NUMBER,
      smsTemplate: DEFAULT_TEMPLATE,
      reminderThresholdMinutes: 45,
      timezone: ZONE,
      onboardingComplete: true,
      isDemo: true,
    },
  });
  await prisma.user.create({
    data: {
      businessId: business.id,
      name: "Mike Hart",
      email: DEMO_EMAIL,
      phone: normalizePhone("512-555-0148"),
      passwordHash,
      role: "owner",
    },
  });
  await prisma.subscription.create({
    data: { businessId: business.id, plan: "trial", status: "trialing" },
  });
  await seedDemoContent(business.id);
  return business;
}

export async function ensureDemoBusiness() {
  if (!isDemoMode()) return null;
  const existing = await prisma.business.findFirst({ where: { isDemo: true } });
  if (existing) return existing;
  return createDemoBusiness();
}

/** Startup seed: load the sample shop only when the database has no businesses yet. */
export async function seedIfEmpty() {
  if (!isDemoMode()) {
    console.log("DEMO_MODE is off. Skipping demo seed.");
    return null;
  }
  const count = await prisma.business.count();
  if (count > 0) {
    console.log("Database already has businesses. Skipping seed.");
    return null;
  }
  return createDemoBusiness();
}

export async function resetDemoContent(businessId: string) {
  const business = await prisma.business.findFirst({ where: { id: businessId, isDemo: true } });
  if (!business) throw new Error("Not a demo business");
  await wipeBusinessData(businessId);
  await seedDemoContent(businessId);
}

export async function resetAllAndSeed() {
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
  return createDemoBusiness();
}
