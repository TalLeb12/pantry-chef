import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json(status: number, body: unknown): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "The request body must be JSON");
  }
}

export function methodNotAllowed(): never {
  throw new HttpError(405, "Method not allowed");
}

/** Turns thrown errors into clear JSON responses; unexpected errors never leak details to the client. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return json(err.status, { error: err.message });
      if (err instanceof ZodError) {
        return json(400, {
          error: "Some fields are missing or invalid",
          fields: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        });
      }
      console.error(err);
      return json(500, { error: "Something went wrong. Please try again." });
    }
  };
}
