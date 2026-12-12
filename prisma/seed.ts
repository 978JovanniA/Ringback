import { loadEnvFile } from "../src/lib/load-env";

loadEnvFile();

async function main() {
  const demo = await import("../src/lib/demo");
  if (process.env.SEED_FORCE === "1") {
    await demo.resetAllAndSeed();
    console.log("Reset the database and loaded the Hart Electric demo.");
  } else {
    const business = await demo.seedIfEmpty();
    console.log(business ? `Demo ready: ${business.name}` : "Seed skipped.");
  }
  const { prisma } = await import("../src/lib/db");
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
