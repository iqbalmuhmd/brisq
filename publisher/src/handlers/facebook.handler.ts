import { IJobPayload, IStatusUpdate } from "@brisq/common";
import { buildAuthClient } from "../clients/auth.client";
import { buildFacebookClient } from "../clients/facebook.client";
import { buildS3Client } from "../clients/s3.client";
import { classifyFacebookError } from "../classifiers/facebook.classifier";
import { JobError, StatusSyncError, UnknownOutcomeError } from "../errors";
import { retryWithBackoff } from "../utils/retryWithBackoff";
import { markTokenDeadAndFail } from "./shared/markTokenDeadAndFail";

type AuthClient = ReturnType<typeof buildAuthClient>;
type FacebookClient = ReturnType<typeof buildFacebookClient>;
type ImageStore = ReturnType<typeof buildS3Client>;
type PublishStatusUpdate = (update: IStatusUpdate) => Promise<void>;

const shouldRetryUpload = (err: unknown) =>
  classifyFacebookError(err, "UPLOAD_IMAGE") === "RETRY";

const shouldRetryPost = (err: unknown) =>
  classifyFacebookError(err, "CREATE_POST") === "RETRY";

export function buildFacebookHandler(
  authClient: AuthClient,
  facebookClient: FacebookClient,
  imageStore: ImageStore,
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

    let photoId: string | undefined;

    if (job.imageKey) {
      try {
        const link = await imageStore.createTemporaryLink(job.imageKey);

        photoId = await retryWithBackoff(
          () => facebookClient.uploadPhoto(accessToken, accountId, link),
          3,
          2000,
          shouldRetryUpload,
        );
      } catch (err) {
        if (classifyFacebookError(err, "UPLOAD_IMAGE") === "DEAD_TOKEN") {
          await markTokenDeadAndFail(
            publishStatusUpdate,
            authClient,
            job,
            accessToken,
          );
          return;
        }
        throw err;
      }
    }

    let platformPostId: string;

    try {
      platformPostId = await retryWithBackoff(
        () => facebookClient.post(accessToken, accountId, job.content, photoId),
        3,
        2000,
        shouldRetryPost,
      );
    } catch (err) {
      const result = classifyFacebookError(err, "CREATE_POST");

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
