import { query } from "@/lib/db";
import { HttpError, readBody, readText, route } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { clientIp, limit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

export const POST = route(async (request) => {
  const body = await readBody(request);
  const email = readText(
    body.email,
    "email",
    "your email address",
    254,
  ).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(
      400,
      "Enter a valid email address, like name@example.com.",
      "email",
    );
  }
  const password = body.password;
  if (typeof password !== "string" || !password) {
    throw new HttpError(400, "Enter a password.", "password");
  }
  if (password.length < 8 || password.length > 200) {
    throw new HttpError(400, "Use between 8 and 200 characters.", "password");
  }

  await limit(`ip:${clientIp(request)}`, 100);
  const [user] = await query<{ id: string }>(
    `INSERT INTO users (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [email, await hashPassword(password)],
  );
  if (!user) {
    throw new HttpError(
      409,
      "An account with this email already exists. Log in instead.",
      "email",
    );
  }
  await createSession(user.id);
});
