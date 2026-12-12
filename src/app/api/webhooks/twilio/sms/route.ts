import { handleSms } from "@/lib/webhook";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return handleSms(request);
}
