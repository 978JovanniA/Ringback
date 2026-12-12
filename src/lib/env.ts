export function isDemoMode() {
  return process.env.DEMO_MODE === "true";
}

export function twilioConfigured() {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
}

export function publicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL ?? "").replace(/\/$/, "");
}

export function cronSecret() {
  return process.env.CRON_SECRET ?? "";
}
