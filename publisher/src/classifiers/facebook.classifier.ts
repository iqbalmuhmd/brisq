import { JobError } from "../errors";
import { FailureResult } from "./types";

// Only the user can fix these, by connecting again.
const NEEDS_RECONNECT = new Set(["190", "10", "200"]);

// Facebook turned the request away, so it very likely did nothing with it.
const REFUSED = new Set(["4", "17", "32", "80001"]);

// Facebook broke somewhere, maybe after doing the work.
const SERVER_BROKE = new Set(["1", "2"]);

export function classifyFacebookError(err: unknown): FailureResult {
  // Without a code, Facebook never explained what happened, like a timeout.
  // The post may already be live, so repeating it could publish it twice.
  if (!(err instanceof JobError) || !err.code) return "UNKNOWN_OUTCOME";

  if (NEEDS_RECONNECT.has(err.code)) return "DEAD_TOKEN";
  if (REFUSED.has(err.code)) return "RETRY";
  if (SERVER_BROKE.has(err.code)) return "UNKNOWN_OUTCOME";

  // Everything else is a problem with the request itself, like an empty post.
  return "PERMANENT";
}
