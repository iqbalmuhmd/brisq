import { JobError } from "../errors";
import { FailureResult, PublishAction } from "./types";

// LinkedIn turned the request away, so it very likely did nothing with it.
const REFUSED = new Set([429, 503]);

// LinkedIn broke somewhere, maybe after doing the work.
const SERVER_BROKE = new Set([500, 502, 504]);

export function classifyLinkedInError(
  err: unknown,
  action: PublishAction,
): FailureResult {
  // An upload shows nothing to anyone, so repeating it is safe.
  // A post may already be live, so repeating it could publish it twice.
  const whenUnsure = action === "CREATE_POST" ? "UNKNOWN_OUTCOME" : "RETRY";

  // Not a JobError means no answer came back, like a timeout.
  if (!(err instanceof JobError)) return whenUnsure;

  if (err.status === 401) return "DEAD_TOKEN";
  if (REFUSED.has(err.status)) return "RETRY";
  if (SERVER_BROKE.has(err.status)) return whenUnsure;

  // Everything else is a problem with the request itself, like a 422.
  return "PERMANENT";
}
