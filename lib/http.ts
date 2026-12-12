import "server-only";
import { getUser, type User } from "./session";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

type Context = { params: Promise<{ id?: string } | undefined> };

/** Turns thrown HttpErrors into JSON and rejects cross-site writes. */
export function route(
  handler: (request: Request, context: Context) => Promise<unknown>,
) {
  return async (request: Request, context: Context) => {
    try {
      if (request.method !== "GET") assertSameOrigin(request);
      return Response.json((await handler(request, context)) ?? { ok: true });
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json(
          { error: error.message, field: error.field },
          { status: error.status },
        );
      }
      console.error(error);
      return Response.json(
        { error: "Something went wrong. Please try again." },
        { status: 500 },
      );
    }
  };
}

/** A route that needs a signed-in user. `id` is the [id] in the URL, if any. */
export function userRoute(
  handler: (user: User, request: Request, id: string) => Promise<unknown>,
) {
  return route(async (request, context) => {
    const user = await getUser();
    if (!user) throw new HttpError(401, "Please log in to continue.");
    // Next.js resolves params to undefined on routes without an [id].
    const id = (await context.params)?.id;
    if (id !== undefined && !UUID.test(id)) throw notFound();
    return handler(user, request, id ?? "");
  });
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isId = (value: string) => UUID.test(value);

const notFound = () => new HttpError(404, "That no longer exists.");

export function found<T>(value: T | undefined): T {
  if (value === undefined) throw notFound();
  return value;
}

function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return; // Not a browser, so there is no cookie to abuse.
  if (
    !URL.canParse(origin) ||
    new URL(origin).host !== request.headers.get("host")
  ) {
    throw new HttpError(403, "Cross-site request blocked.");
  }
}

export async function readBody(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Expected a JSON object.");
  }
  return body as Record<string, unknown>;
}

export function readText(
  value: unknown,
  field: string,
  label: string,
  max: number,
) {
  // Postgres text cannot hold null characters.
  const text =
    typeof value === "string" ? value.replaceAll("\0", "").trim() : "";
  if (!text) throw new HttpError(400, `Enter ${label}.`, field);
  if (text.length > max) {
    throw new HttpError(400, `Keep it under ${max} characters.`, field);
  }
  return text;
}
