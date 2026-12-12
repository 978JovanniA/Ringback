"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AccountError, assignTwilioNumber, cleanBusinessProfile } from "@/lib/accounts";
import { prisma } from "@/lib/db";
import { resetDemoContent } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { getCurrent, requireOnboarded, requireUser } from "@/lib/session";

function readProfile(formData: FormData) {
  return cleanBusinessProfile({
    name: String(formData.get("name") ?? ""),
    trade: String(formData.get("trade") ?? ""),
    timezone: String(formData.get("timezone") ?? ""),
    template: String(formData.get("template") ?? ""),
    threshold: Number(formData.get("threshold") ?? "45"),
    phone: String(formData.get("phone") ?? ""),
  });
}

export async function completeOnboarding(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const current = await getCurrent();
  if (!current) redirect("/login");
  try {
    const profile = readProfile(formData);
    const skip = formData.get("skipTwilio") === "1";
    const rawNumber = String(formData.get("twilioNumber") ?? "");
    if (!skip && !rawNumber.trim()) {
      return { error: "Add your Twilio number, or skip this step." };
    }
    if (!skip) await assignTwilioNumber(current.user.businessId, rawNumber);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: current.user.id }, data: { phone: profile.phone } });
      await tx.business.update({
        where: { id: current.user.businessId },
        data: {
          name: profile.name,
          trade: profile.trade,
          timezone: profile.timezone,
          smsTemplate: profile.smsTemplate,
          reminderThresholdMinutes: profile.reminderThresholdMinutes,
          onboardingComplete: true,
        },
      });
    });
  } catch (error) {
    if (error instanceof AccountError) return { error: error.message };
    throw error;
  }
  redirect("/today");
}

export async function saveSettings(
  _prev: { error?: string; ok?: boolean },
  formData: FormData,
): Promise<{ error?: string; ok?: boolean }> {
  const current = await requireOnboarded();
  try {
    const profile = readProfile(formData);
    const rawNumber = String(formData.get("twilioNumber") ?? "");
    await prisma.user.update({
      where: { id: current.user.id },
      data: { phone: profile.phone, name: String(formData.get("ownerName") ?? current.user.name).trim() || current.user.name },
    });
    await prisma.business.update({
      where: { id: current.user.businessId },
      data: {
        name: profile.name,
        trade: profile.trade,
        timezone: profile.timezone,
        smsTemplate: profile.smsTemplate,
        reminderThresholdMinutes: profile.reminderThresholdMinutes,
      },
    });
    await assignTwilioNumber(current.user.businessId, rawNumber.trim() ? rawNumber : null);
  } catch (error) {
    if (error instanceof AccountError) return { error: error.message };
    throw error;
  }
  revalidatePath("/settings");
  revalidatePath("/today");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resetDemo() {
  const current = await requireUser();
  if (!current.user.business.isDemo || !isDemoMode()) redirect("/settings");
  await resetDemoContent(current.user.businessId);
  revalidatePath("/today");
  revalidatePath("/queue");
  revalidatePath("/clients");
  redirect("/today");
}
