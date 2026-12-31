import { IJobPayload, IStatusUpdate } from "@brisq/common";
import { buildAuthClient } from "../clients/auth.client";
import { buildLinkedInClient } from "../clients/linkedin.client";
import { classifyLinkedInError } from "../classifiers/linkedin.classifier";
import { retryWithBackoff } from "../utils/retryWithBackoff";
import { JobError, StatusSyncError, UnknownOutcomeError } from "../errors";
import { markTokenDeadAndFail } from "./shared/markTokenDeadAndFail";
import { buildS3Client } from "../clients/s3.client";

type AuthClient = ReturnType<typeof buildAuthClient>;
type LinkedInClient = ReturnType<typeof buildLinkedInClient>;
type ImageStore = ReturnType<typeof buildS3Client>;

type PublishStatusUpdate = (update: IStatusUpdate) => Promise<void>;

const shouldRetryUpload = (err: unknown) =>
  classifyLinkedInError(err, "UPLOAD_IMAGE") === "RETRY";

const shouldRetryPost = (err: unknown) =>
  classifyLinkedInError(err, "CREATE_POST") === "RETRY";

export function buildLinkedInHandler(
  authClient: AuthClient,
  linkedInClient: LinkedInClient,
  imageStore: ImageStore,
  publishStatusUpdate: PublishStatusUpdate,
) {
  return async (job: IJobPayload) => {
    let accessToken: string;
    let accountId: string | null;
    let imageUrn: string | undefined;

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

    if (job.imageKey) {
      try {
        const bytes = await imageStore.getObject(job.imageKey);

        const upload = await retryWithBackoff(
          () => linkedInClient.initializeImageUpload(accessToken, accountId),
          3,
          2000,
          shouldRetryUpload,
        );

        await retryWithBackoff(
          () =>
            linkedInClient.uploadImage(accessToken, upload.uploadUrl, bytes),
          3,
          2000,
          shouldRetryUpload,
        );

        imageUrn = upload.imageUrn;
      } catch (err) {
        if (classifyLinkedInError(err, "UPLOAD_IMAGE") === "DEAD_TOKEN") {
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

    let platformPostId: string | undefined;

    try {
      platformPostId = await retryWithBackoff(
        () =>
          linkedInClient.post(accessToken, accountId, job.content, imageUrn),
        3,
        2000,
        shouldRetryPost,
      );
    } catch (err) {
      const result = classifyLinkedInError(err, "CREATE_POST");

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
        throw new UnknownOutcomeError("LinkedIn post outcome unknown", err);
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
        "The LinkedIn operation succeeded. The status synchronization operation failed.",
        err,
      );
    }
  };
}
