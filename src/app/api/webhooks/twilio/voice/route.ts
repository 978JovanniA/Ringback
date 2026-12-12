import { handleVoice } from "@/lib/webhook";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return handleVoice(request);
}
