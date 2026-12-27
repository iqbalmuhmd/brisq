import { JobError } from "../errors";

// The publisher handles one job at a time, so a long wait holds up
// everyone else's posts.
const MAX_WAIT_MS = 8000;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// The caller must say which errors are safe to retry. Repeating a request
// that already worked could publish the same post twice.
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number,
  baseDelayMs: number,
  shouldRetry: (err: unknown) => boolean,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!shouldRetry(err)) throw err;
      if (attempt >= maxRetries) throw err;

      // The platform knows best when it will be ready again, so its own
      // wait time wins over ours.
      const retryAfterMs =
        err instanceof JobError ? err.retryAfterMs : undefined;
      const delayMs = retryAfterMs ?? baseDelayMs * 2 ** attempt;

      if (delayMs > MAX_WAIT_MS) throw err;
      await sleep(delayMs);
    }
  }
}
