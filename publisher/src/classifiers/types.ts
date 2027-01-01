export type FailureResult =
  | "RETRY"
  | "PERMANENT"
  | "DEAD_TOKEN"
  | "UNKNOWN_OUTCOME";

// Repeating an upload is harmless, repeating a post is not,
// so the same error can need a different result.
export type PublishAction = "UPLOAD_IMAGE" | "CREATE_POST";
