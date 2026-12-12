import { loadEnvFile } from "../src/lib/load-env";

loadEnvFile();

async function main() {
  const { runReminders } = await import("../src/lib/reminders");
  const { prisma } = await import("../src/lib/db");
  const result = await runReminders();
  console.log(`Reminders sent: ${result.reminded}`);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
