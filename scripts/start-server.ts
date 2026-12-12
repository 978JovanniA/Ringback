import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { loadEnvFile } from "../src/lib/load-env";
import { sqliteFilePath } from "../src/lib/sqlite-path";

loadEnvFile();

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:./dev.db";
}

const databaseFile = sqliteFilePath(process.env.DATABASE_URL);
if (databaseFile) {
  mkdirSync(path.dirname(databaseFile), { recursive: true });
}

function run(command: string, args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env: process.env });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} exited ${code}`));
    });
  });
}

async function main() {
  await run("npx", ["prisma", "migrate", "deploy"]);
  await run("npx", ["tsx", "prisma/seed.ts"]);
  const port = process.env.PORT ?? "3000";
  const server = spawn("npx", ["next", "start", "--hostname", "0.0.0.0", "--port", port], {
    stdio: "inherit",
    env: process.env,
  });
  server.on("exit", (code) => process.exit(code ?? 1));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
