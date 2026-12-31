import { JobError } from "../errors";
import { FailureResult, PublishAction } from "./types";

// Only the user can fix these, by connecting again.
const NEEDS_RECONNECT = new Set(["190", "10", "200"]);

// Facebook turned the request away, so it very likely did nothing with it.
const REFUSED = new Set(["4", "17", "32", "80001"]);

// Facebook broke somewhere, maybe after doing the work.
const SERVER_BROKE = new Set(["1", "2"]);

export function classifyFacebookError(
  err: unknown,
  action: PublishAction,
): FailureResult {
  // An upload shows nothing to anyone, so repeating it is safe.
  // A post may already be live, so repeating it could publish it twice.
  const whenUnsure = action === "CREATE_POST" ? "UNKNOWN_OUTCOME" : "RETRY";

  // Without a code, Facebook never explained what happened, like a timeout.
  if (!(err instanceof JobError) || !err.code) return whenUnsure;

  if (NEEDS_RECONNECT.has(err.code)) return "DEAD_TOKEN";
  if (REFUSED.has(err.code)) return "RETRY";
  if (SERVER_BROKE.has(err.code)) return whenUnsure;

  // Everything else is a problem with the request itself, like an empty post.
  return "PERMANENT";
}
