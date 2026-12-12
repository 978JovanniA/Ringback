import crypto from "node:crypto";
import { cronSecret, isDemoMode } from "./env";

export function cronAuthorized(request: Request) {
  const secret = cronSecret();
  if (!secret) return isDemoMode();
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const left = Buffer.from(header);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}
