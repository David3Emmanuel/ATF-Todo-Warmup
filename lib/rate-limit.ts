import "server-only";
import { query } from "./db";
import { HttpError } from "./http";

/** Counts an attempt, and rejects it once `max` is passed in 15 minutes. */
export async function limit(key: string, max: number) {
  const [row] = await query<{ hits: number }>(
    `INSERT INTO rate_limits AS r (key, hits, resets_at)
     VALUES ($1, 1, now() + interval '15 minutes')
     ON CONFLICT (key) DO UPDATE SET
       hits = CASE WHEN r.resets_at < now() THEN 1 ELSE r.hits + 1 END,
       resets_at = CASE WHEN r.resets_at < now()
                        THEN excluded.resets_at ELSE r.resets_at END
     RETURNING hits`,
    [key],
  );
  if (row.hits > max) {
    throw new HttpError(
      429,
      "Too many attempts. Wait 15 minutes and try again.",
    );
  }
}

export async function clearLimit(key: string) {
  await query("DELETE FROM rate_limits WHERE key = $1 OR resets_at < now()", [
    key,
  ]);
}

export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
