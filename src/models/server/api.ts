import { AppwriteException } from "node-appwrite";
import { getCurrentUser } from "@/lib/session";
import { plainText, sanitizeRichText } from "./rich-text";

export class RequestError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function mutation(handler: (request: Request, actorId: string) => Promise<Response>) {
  return async (request: Request) => {
    try {
      const origin = request.headers.get("origin");
      if (origin) {
        const source = URL.canParse(origin) ? new URL(origin) : null;
        // Next can use an internal hostname for request.url behind a proxy.
        // The Host header identifies the destination the browser actually requested.
        const host = request.headers.get("host") ?? new URL(request.url).host;
        if (!source || !["http:", "https:"].includes(source.protocol) || source.host !== host) {
          throw new RequestError("Invalid request origin.", 403);
        }
      }
      const user = await getCurrentUser();
      if (!user) throw new RequestError("Sign in to continue.", 401);
      return await handler(request, user.id);
    } catch (error) {
      if (error instanceof RequestError) return Response.json({error: error.message}, {status: error.status});
      if (error instanceof AppwriteException) {
        if (error.code === 409) return Response.json({error: "The discussion changed. Refresh and try again."}, {status: 409});
        if (error.code === 404 && ["row_not_found", "document_not_found"].includes(error.type)) {
          return Response.json({error: "This post is no longer available."}, {status: 404});
        }
      }
      console.error("Community operation failed", error instanceof AppwriteException ? error.type : "unexpected error");
      return Response.json({error: "Could not save your changes. Please try again."}, {status: 503});
    }
  };
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  let value: unknown;
  try { value = await request.json(); } catch { throw new RequestError("Invalid JSON body."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new RequestError("Invalid request body.");
  return value as Record<string, unknown>;
}

export function rowId(value: unknown): string {
  if (typeof value !== "string" || !/^[a-z\d][a-z\d._-]{0,35}$/i.test(value)) throw new RequestError("Invalid post ID.");
  return value;
}

export function postType(value: unknown): "question" | "answer" {
  if (value !== "question" && value !== "answer") throw new RequestError("Invalid post type.");
  return value;
}

export function richContent(value: unknown): string {
  if (typeof value !== "string" || value.length > 100_000) throw new RequestError("Enter a post of up to 100,000 characters.");
  const safe = sanitizeRichText(value);
  if (!plainText(safe)) throw new RequestError("Write some text for your post.");
  return safe;
}

export function assertOwner(authorId: string, actorId: string) {
  if (authorId !== actorId) throw new RequestError("Only the author may change this post.", 403);
}

