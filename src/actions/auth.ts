"use server";

import { AccountError, registerOwner } from "@/lib/accounts";
import { DEMO_EMAIL } from "@/lib/constants";
import { isDemoMode } from "@/lib/env";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession, destroySession } from "@/lib/session";
import { redirect } from "next/navigation";

export async function signup(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  try {
    const result = await registerOwner({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    });
    await createSession(result.user.id);
  } catch (error) {
    if (error instanceof AccountError) return { error: error.message };
    throw error;
  }
  redirect("/onboarding");
}

export async function login(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = await prisma.user.findUnique({ where: { email }, include: { business: true } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "That email and password do not match." };
  }
  await createSession(user.id);
  redirect(user.business.onboardingComplete ? "/today" : "/onboarding");
}

export async function enterDemo(): Promise<void> {
  if (!isDemoMode()) redirect("/login");
  const user = await prisma.user.findUnique({ where: { email: DEMO_EMAIL }, include: { business: true } });
  if (!user?.business.isDemo) redirect("/login");
  await createSession(user.id);
  redirect("/today");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
