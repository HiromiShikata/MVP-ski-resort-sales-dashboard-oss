import { jsonResponse } from "./json-response";

export function saasErrorResponse(error: string, messages: string[], status: number): Response {
  return jsonResponse({ error, messages }, status);
}
