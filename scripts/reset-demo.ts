import { loadEnvFile } from "../src/lib/load-env";

loadEnvFile();

async function main() {
  const { prisma } = await import("../src/lib/db");
  const { resetDemoContent } = await import("../src/lib/demo");
  const business = await prisma.business.findFirst({ where: { isDemo: true } });
  if (!business) throw new Error("Demo business is missing");
  await resetDemoContent(business.id);
  const luis = await prisma.callback.findFirst({
    where: { businessId: business.id, callerName: "Luis Garcia" },
  });
  console.log(`Reset ${business.name}. Luis urgency: ${luis?.urgency ?? "missing"}`);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
