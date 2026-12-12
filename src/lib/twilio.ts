import twilio from "twilio";
import { isDemoMode, publicBaseUrl, twilioConfigured } from "./env";
import { escapeXml } from "./template";

export type SmsResult = {
  sid: string;
  status: "sent" | "demo" | "failed";
  error: string;
};

export async function deliverSms(input: {
  to: string;
  from: string | null;
  body: string;
  /** Log the text and do not call Twilio. Used by demo simulate and sample data. */
  demoSend?: boolean;
}): Promise<SmsResult> {
  if (input.demoSend || !twilioConfigured()) {
    if (input.demoSend || isDemoMode()) {
      return { sid: `demo_${crypto.randomUUID()}`, status: "demo", error: "" };
    }
    return { sid: "", status: "failed", error: "Twilio credentials are not configured." };
  }
  if (!input.from) {
    return { sid: "", status: "failed", error: "This business has no Twilio number yet." };
  }
  try {
    const client = twilio(process.env.TWILIO_ACCOUNT_SID ?? "", process.env.TWILIO_AUTH_TOKEN ?? "");
    const message = await client.messages.create({ to: input.to, from: input.from, body: input.body });
    return { sid: message.sid, status: "sent", error: "" };
  } catch (error) {
    return { sid: "", status: "failed", error: error instanceof Error ? error.message : "SMS failed" };
  }
}

export function signedWebhookUrl(request: Request) {
  const url = new URL(request.url);
  const base = publicBaseUrl();
  if (!base) return request.url;
  return `${base}${url.pathname}${url.search}`;
}

export function twilioSignatureValid(request: Request, params: Record<string, string>) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return isDemoMode();
  const signature = request.headers.get("x-twilio-signature") ?? "";
  if (!signature) return false;
  try {
    return twilio.validateRequest(token, signature, signedWebhookUrl(request), params);
  } catch {
    return false;
  }
}

export function buildVoicemailTwiml(businessName: string) {
  const name = escapeXml(businessName.trim() || "our shop");
  const base = publicBaseUrl();
  const attrs = ['maxLength="120"', 'playBeep="true"', 'timeout="5"', 'transcribe="true"'];
  if (base) {
    attrs.push(`transcribeCallback="${escapeXml(`${base}/api/webhooks/twilio/transcription`)}"`);
    attrs.push(`recordingStatusCallback="${escapeXml(`${base}/api/webhooks/twilio/recording`)}"`);
    attrs.push('recordingStatusCallbackMethod="POST"');
  }
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Say voice="Polly.Joanna">You have reached ${name}. We are on a job site and cannot pick up. Leave a short message and we will call you back.</Say><Record ${attrs.join(" ")} /></Response>`;
}

export function emptyTwiml() {
  return `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`;
}
