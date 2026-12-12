import path from "node:path";

/** Absolute filesystem path for a Prisma SQLite `file:` URL, or null for other databases. */
export function sqliteFilePath(databaseUrl: string, cwd = process.cwd()): string | null {
  if (!databaseUrl.startsWith("file:")) return null;
  let spec = databaseUrl.slice("file:".length);
  if (spec.startsWith("///")) spec = spec.slice(2);
  if (!path.isAbsolute(spec)) {
    spec = path.resolve(cwd, "prisma", spec);
  }
  return spec;
}
