import { BadGatewayError, ServiceUnavailableError } from "@brisq/common";

const UNREACHABLE_CODES = [
  "ECONNREFUSED",
  "ENOTFOUND",
  "UND_ERR_CONNECT_TIMEOUT",
];

export function toUpstreamError(error: unknown): unknown {
  const cause = (error as { cause?: { code?: unknown } } | null)?.cause;
  const code = typeof cause?.code === "string" ? cause.code : undefined;
  
  if (code && UNREACHABLE_CODES.includes(code)) {
    console.error("Upstream unreachable:", error);
    return new ServiceUnavailableError();
  }

  if (error instanceof SyntaxError) {
    console.error("Upstream sent an unreadable response:", error);
    return new BadGatewayError();
  }

  return error;
}
