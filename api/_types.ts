import type { IncomingMessage, ServerResponse } from "node:http";

/** Bentuk minimal request/response Vercel yang dipakai API ini. */
export interface ApiRequest extends IncomingMessage {
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface ApiResponse extends ServerResponse {
  status(code: number): ApiResponse;
  json(body: unknown): ApiResponse;
  redirect(code: number, url: string): ApiResponse;
}
