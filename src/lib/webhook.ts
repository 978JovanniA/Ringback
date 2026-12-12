import {
  attachRecording,
  attachTranscription,
  businessForNumber,
  captureInboundSms,
  captureMissedCall,
  TenantError,
} from "./callbacks";
import { buildVoicemailTwiml, emptyTwiml, twilioSignatureValid } from "./twilio";

export async function readParams(request: Request) {
  const form = await request.formData();
  const params: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") params[key] = value;
  }
  return params;
}

function text(status: number, body: string) {
  return new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

function xml(status: number, body: string) {
  return new Response(body, { status, headers: { "content-type": "text/xml; charset=utf-8" } });
}

export async function handleVoice(request: Request) {
  const params = await readParams(request);
  if (!twilioSignatureValid(request, params)) return text(403, "Invalid signature");
  const callSid = params.CallSid ?? "";
  const from = params.From ?? "";
  const to = params.To ?? "";
  if (!callSid || !from || !to) return text(400, "Missing CallSid, From, or To");
  const business = await businessForNumber(to);
  if (!business) return text(404, "Unknown Twilio number");
  await captureMissedCall({
    businessId: business.id,
    from,
    callSid,
    recordingUrl: params.RecordingUrl,
    transcription: params.TranscriptionText,
    source: "voice",
  });
  return xml(200, buildVoicemailTwiml(business.name));
}

export async function handleRecording(request: Request) {
  const params = await readParams(request);
  if (!twilioSignatureValid(request, params)) return text(403, "Invalid signature");
  const callSid = params.CallSid ?? "";
  const recordingUrl = params.RecordingUrl ?? "";
  const status = params.RecordingStatus ?? "completed";
  if (!callSid || !recordingUrl || status !== "completed") return new Response(null, { status: 204 });
  await attachRecording(callSid, recordingUrl);
  return new Response(null, { status: 204 });
}

export async function handleTranscription(request: Request) {
  const params = await readParams(request);
  if (!twilioSignatureValid(request, params)) return text(403, "Invalid signature");
  const callSid = params.CallSid ?? "";
  const transcript = params.TranscriptionText ?? "";
  const status = params.TranscriptionStatus ?? "completed";
  if (!callSid) return text(400, "Missing CallSid");
  if (status !== "completed") return new Response(null, { status: 204 });
  const updated = await attachTranscription(callSid, transcript, params.RecordingUrl);
  if (!updated && params.From && params.To) {
    const business = await businessForNumber(params.To);
    if (!business) return text(404, "Unknown Twilio number");
    await captureMissedCall({
      businessId: business.id,
      from: params.From,
      callSid,
      transcription: transcript,
      recordingUrl: params.RecordingUrl,
      source: "voice",
    });
  }
  return new Response(null, { status: 204 });
}

export async function handleSms(request: Request) {
  const params = await readParams(request);
  if (!twilioSignatureValid(request, params)) return text(403, "Invalid signature");
  const from = params.From ?? "";
  const to = params.To ?? "";
  const body = params.Body ?? "";
  if (!from || !to || !body.trim()) return text(400, "Missing From, To, or Body");
  const business = await businessForNumber(to);
  if (!business) return text(404, "Unknown Twilio number");
  try {
    await captureInboundSms({
      businessId: business.id,
      from,
      to,
      body,
      messageSid: params.MessageSid || null,
    });
  } catch (error) {
    if (error instanceof TenantError) return text(404, "Unknown Twilio number");
    throw error;
  }
  return xml(200, emptyTwiml());
}
