import { cronAuthorized } from "@/lib/cron-auth";
import { runReminders } from "@/lib/reminders";

export const dynamic = "force-dynamic";

async function run(request: Request) {
  if (!cronAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runReminders();
  return Response.json(result);
}

export function GET(request: Request) {
  return run(request);
}

export function POST(request: Request) {
  return run(request);
}
