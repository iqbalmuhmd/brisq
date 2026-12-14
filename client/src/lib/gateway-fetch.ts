import "server-only";
import { env } from "@/config/env";

export function gatewayFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);

  if (env.originSecret) {
    headers.set("x-origin-secret", env.originSecret);
  }

  return fetch(`${env.gatewayUrl}${path}`, { ...init, headers });
}
