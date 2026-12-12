import { query } from "@/lib/db";
import { HttpError, readBody, readText, route } from "@/lib/http";
import { verifyPassword } from "@/lib/password";
import { clearLimit, clientIp, limit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

export const POST = route(async (request) => {
  const body = await readBody(request);
  const email = readText(
    body.email,
    "email",
    "your email address",
    254,
  ).toLowerCase();
  const password = body.password;
  if (typeof password !== "string" || !password) {
    throw new HttpError(400, "Enter your password.", "password");
  }

  const ip = clientIp(request);
  const key = `login:${ip}:${email}`;
  await limit(`ip:${ip}`, 100);
  await limit(key, 10);

  const [user] = await query<{ id: string; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = $1",
    [email],
  );
  const valid = await verifyPassword(
    password.slice(0, 201),
    user?.password_hash,
  );
  if (!user || !valid) {
    throw new HttpError(401, "That email and password don't match.");
  }
  await clearLimit(key);
  await createSession(user.id);
});
