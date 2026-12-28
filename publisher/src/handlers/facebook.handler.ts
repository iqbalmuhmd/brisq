import { IJobPayload, IStatusUpdate } from "@brisq/common";
import { buildAuthClient } from "../clients/auth.client";
import { buildFacebookClient } from "../clients/facebook.client";
import { classifyFacebookError } from "../classifiers/facebook.classifier";
import { JobError, StatusSyncError, UnknownOutcomeError } from "../errors";
import { retryWithBackoff } from "../utils/retryWithBackoff";
import { markTokenDeadAndFail } from "./shared/markTokenDeadAndFail";

type AuthClient = ReturnType<typeof buildAuthClient>;
type FacebookClient = ReturnType<typeof buildFacebookClient>;
type PublishStatusUpdate = (update: IStatusUpdate) => Promise<void>;

const shouldRetry = (err: unknown) => classifyFacebookError(err) === "RETRY";

export function buildFacebookHandler(
  authClient: AuthClient,
  facebookClient: FacebookClient,
  publishStatusUpdate: PublishStatusUpdate,
) {
  return async (job: IJobPayload) => {
    let accessToken: string;
    let accountId: string | null;

    try {
      const result = await authClient.getToken(job.userId, job.platform);
      accessToken = result.accessToken;
      accountId = result.accountId;
    } catch (err) {
      if (
        err instanceof JobError &&
        err.status === 404 &&
        err.code === "TOKEN_DEAD"
      ) {
        await markTokenDeadAndFail(publishStatusUpdate, authClient, job);
        return;
      }
      throw err;
    }

    if (!accountId) {
      await markTokenDeadAndFail(
        publishStatusUpdate,
        authClient,
        job,
        accessToken,
      );
      return;
    }

    let platformPostId: string;

    try {
      platformPostId = await retryWithBackoff(
        () => facebookClient.post(accessToken, accountId, job.content),
        3,
        2000,
        shouldRetry,
      );
    } catch (err) {
      const result = classifyFacebookError(err);

      if (result === "DEAD_TOKEN") {
        await markTokenDeadAndFail(
          publishStatusUpdate,
          authClient,
          job,
          accessToken,
        );
        return;
      }
      if (result === "UNKNOWN_OUTCOME") {
        throw new UnknownOutcomeError("Facebook post outcome unknown", err);
      }
      throw err;
    }

    try {
      await publishStatusUpdate({
        postId: job.postId,
        platform: job.platform,
        status: "SUCCEEDED",
        platformPostId,
      });
    } catch (err) {
      throw new StatusSyncError(
        "The Facebook post is live, but its status could not be saved.",
        err,
      );
    }
  };
}
