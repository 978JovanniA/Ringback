import { DEFAULT_TEMPLATE, isThreshold, isTimezone, isTrade } from "./constants";
import { prisma } from "./db";
import { hashPassword } from "./password";
import { isValidPhone, normalizePhone } from "./phones";

export class AccountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountError";
  }
}

export async function registerOwner(input: { name: string; email: string; password: string }) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 80) throw new AccountError("Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AccountError("Enter a valid email.");
  if (input.password.length < 8 || input.password.length > 72) {
    throw new AccountError("Use a password between 8 and 72 characters.");
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AccountError("An account with that email already exists.");
  const passwordHash = await hashPassword(input.password);
  return prisma.$transaction(async (tx) => {
    const business = await tx.business.create({
      data: { name: "", smsTemplate: DEFAULT_TEMPLATE, onboardingComplete: false },
    });
    const user = await tx.user.create({
      data: { businessId: business.id, name, email, passwordHash, role: "owner" },
    });
    const subscription = await tx.subscription.create({
      data: { businessId: business.id, plan: "trial", status: "trialing" },
    });
    return { user, business, subscription };
  });
}

export async function assignTwilioNumber(businessId: string, raw: string | null) {
  if (!raw || !raw.trim()) {
    return prisma.business.update({ where: { id: businessId }, data: { twilioNumber: null } });
  }
  if (!isValidPhone(raw)) throw new AccountError("Enter a real phone number, including the area code.");
  const twilioNumber = normalizePhone(raw);
  const taken = await prisma.business.findUnique({ where: { twilioNumber } });
  if (taken && taken.id !== businessId) {
    throw new AccountError("That Twilio number is already connected to another business.");
  }
  return prisma.business.update({ where: { id: businessId }, data: { twilioNumber } });
}

export function cleanBusinessProfile(input: {
  name: string;
  trade: string;
  timezone: string;
  template: string;
  threshold: number;
  phone: string;
}) {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) throw new AccountError("Enter your business name.");
  if (!isTrade(input.trade)) throw new AccountError("Pick a trade.");
  if (!isTimezone(input.timezone)) throw new AccountError("Pick a timezone.");
  const template = input.template.trim();
  if (template.length < 12 || template.length > 480) {
    throw new AccountError("The auto-text needs to be between 12 and 480 characters.");
  }
  if (!isThreshold(input.threshold)) throw new AccountError("Pick a reminder threshold.");
  if (!isValidPhone(input.phone)) throw new AccountError("Enter your cell number, including the area code.");
  return {
    name,
    trade: input.trade,
    timezone: input.timezone,
    smsTemplate: template,
    reminderThresholdMinutes: input.threshold,
    phone: normalizePhone(input.phone),
  };
}
