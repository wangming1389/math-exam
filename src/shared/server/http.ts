import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApplicationError, type ErrorCode } from "@/shared/domain/application-error";

const errorStatus: Record<ErrorCode, number> = {
  validation: 400,
  unauthenticated: 401,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  unavailable: 503,
  too_large: 413,
};

export class HttpError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

function failureOf(error: unknown): { status: number; message: string } {
  if (error instanceof HttpError) return { status: error.status, message: error.message };
  if (error instanceof ApplicationError)
    return { status: errorStatus[error.code], message: error.message };
  if (error instanceof ZodError)
    return { status: 400, message: error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  return { status: 500, message: "Hệ thống đang bận. Vui lòng thử lại." };
}

export async function endpoint(action: () => Promise<unknown>) {
  try {
    return NextResponse.json(await action(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const { status, message } = failureOf(error);
    if (status === 500)
      console.error("Request failed:", error instanceof Error ? error.name : "Unknown error");
    return NextResponse.json(
      { error: message },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const source = new URL(request.url);
  // Host is the browser-facing domain; Next dev can normalize request.url to localhost.
  const host = request.headers.get("host") ?? source.host;
  const forwardedProtocol = process.env.VERCEL ? request.headers.get("x-forwarded-proto") : null;
  const protocol =
    forwardedProtocol === "https" || forwardedProtocol === "http"
      ? `${forwardedProtocol}:`
      : source.protocol;
  const target = new URL(`${protocol}//${host}`);
  if (!origin || origin !== target.origin) throw new HttpError("Yêu cầu không hợp lệ.", 403);
}

export async function readBody(request: Request, maxBytes = 200_000) {
  // Bound the body before parsing, including requests without Content-Length.
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError("Thiếu dữ liệu.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new HttpError("Dữ liệu quá lớn.", 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function readJson(request: Request, maxBytes = 200_000): Promise<unknown> {
  const body = await readBody(request, maxBytes);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw new HttpError("Dữ liệu không hợp lệ.");
  }
}
