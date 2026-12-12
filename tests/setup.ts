import { afterAll } from "vitest";

process.env.DATABASE_URL = "file:./test.db";
process.env.DEMO_MODE = "true";
process.env.PUBLIC_BASE_URL = "http://localhost:3000";
process.env.CRON_SECRET = "test-cron";
delete process.env.TWILIO_ACCOUNT_SID;
delete process.env.TWILIO_AUTH_TOKEN;

afterAll(async () => {
  const { prisma } = await import("../src/lib/db");
  await prisma.$disconnect();
});
