import { IJobPayload, Platform } from "@brisq/common";
import { buildLinkedInHandler } from "../linkedin.handler";
import { JobError, StatusSyncError, UnknownOutcomeError } from "../../errors";

type HandlerDeps = Parameters<typeof buildLinkedInHandler>;

const authClient = {
  getToken: jest.fn(),
  invalidateToken: jest.fn(),
};
const linkedInClient = {
  initializeImageUpload: jest.fn(),
  uploadImage: jest.fn(),
  post: jest.fn(),
};
const imageStore = {
  getObject: jest.fn(),
};
const publishStatusUpdate = jest.fn();

const handle = buildLinkedInHandler(
  authClient as unknown as HandlerDeps[0],
  linkedInClient as unknown as HandlerDeps[1],
  imageStore as unknown as HandlerDeps[2],
  publishStatusUpdate,
);

const textJob: IJobPayload = {
  jobId: "job-1",
  postId: "post-1",
  userId: "user-1",
  platform: Platform.LINKEDIN,
  content: "Hello LinkedIn",
};

const imageJob: IJobPayload = { ...textJob, imageKey: "uploads/user-1/a.png" };

const tokenDeadUpdate = {
  postId: "post-1",
  platform: Platform.LINKEDIN,
  status: "FAILED",
  errorCode: "ACCESS_TOKEN_DEAD",
  errorMessage: expect.any(String),
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
  authClient.getToken.mockResolvedValue({
    accessToken: "token-abc",
    accountId: "person-1",
  });
  authClient.invalidateToken.mockResolvedValue(undefined);
  linkedInClient.post.mockResolvedValue("urn:li:share:123");
  publishStatusUpdate.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("linkedInHandler: success", () => {
  it("posts the text and marks the post SUCCEEDED with its LinkedIn ID", async () => {
    await handle(textJob);

    expect(authClient.getToken).toHaveBeenCalledWith("user-1", Platform.LINKEDIN);
    expect(linkedInClient.post).toHaveBeenCalledWith(
      "token-abc",
      "person-1",
      "Hello LinkedIn",
      undefined,
    );
    expect(imageStore.getObject).not.toHaveBeenCalled();
    expect(publishStatusUpdate).toHaveBeenCalledWith({
      postId: "post-1",
      platform: Platform.LINKEDIN,
      status: "SUCCEEDED",
      platformPostId: "urn:li:share:123",
    });
  });

  it("reads the image from S3, uploads it, and posts with the image URN", async () => {
    const bytes = Buffer.from([1, 2, 3]);
    imageStore.getObject.mockResolvedValue(bytes);
    linkedInClient.initializeImageUpload.mockResolvedValue({
      uploadUrl: "https://upload.example",
      imageUrn: "urn:li:image:123",
    });
    linkedInClient.uploadImage.mockResolvedValue(undefined);

    await handle(imageJob);

    expect(imageStore.getObject).toHaveBeenCalledWith("uploads/user-1/a.png");
    expect(linkedInClient.initializeImageUpload).toHaveBeenCalledWith(
      "token-abc",
      "person-1",
    );
    expect(linkedInClient.uploadImage).toHaveBeenCalledWith(
      "token-abc",
      "https://upload.example",
      bytes,
    );
    expect(linkedInClient.post).toHaveBeenCalledWith(
      "token-abc",
      "person-1",
      "Hello LinkedIn",
      "urn:li:image:123",
    );
    expect(publishStatusUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "SUCCEEDED" }),
    );
  });
});

describe("linkedInHandler: dead tokens", () => {
  it("marks the post FAILED without posting when auth says the token is dead", async () => {
    authClient.getToken.mockRejectedValue(
      new JobError("token dead", 404, undefined, "TOKEN_DEAD"),
    );

    await handle(textJob);

    expect(linkedInClient.post).not.toHaveBeenCalled();
    expect(authClient.invalidateToken).not.toHaveBeenCalled();
    expect(publishStatusUpdate).toHaveBeenCalledWith(tokenDeadUpdate);
  });

  it("rethrows other errors from the token fetch", async () => {
    const error = new JobError("auth down", 500);
    authClient.getToken.mockRejectedValue(error);

    await expect(handle(textJob)).rejects.toBe(error);
    expect(publishStatusUpdate).not.toHaveBeenCalled();
  });

  it("invalidates the token and fails the post when there is no account id", async () => {
    authClient.getToken.mockResolvedValue({
      accessToken: "token-abc",
      accountId: null,
    });

    await handle(textJob);

    expect(linkedInClient.post).not.toHaveBeenCalled();
    expect(authClient.invalidateToken).toHaveBeenCalledWith(
      "user-1",
      Platform.LINKEDIN,
      "token-abc",
    );
    expect(publishStatusUpdate).toHaveBeenCalledWith(tokenDeadUpdate);
  });

  it("invalidates the token and fails the post when LinkedIn rejects the post with 401", async () => {
    linkedInClient.post.mockRejectedValue(new JobError("unauthorized", 401));

    await expect(handle(textJob)).resolves.toBeUndefined();

    expect(authClient.invalidateToken).toHaveBeenCalledWith(
      "user-1",
      Platform.LINKEDIN,
      "token-abc",
    );
    expect(publishStatusUpdate).toHaveBeenCalledWith(tokenDeadUpdate);
  });

  it("invalidates the token and fails the post when the image upload gets a 401", async () => {
    imageStore.getObject.mockResolvedValue(Buffer.from([1]));
    linkedInClient.initializeImageUpload.mockRejectedValue(
      new JobError("unauthorized", 401),
    );

    await expect(handle(imageJob)).resolves.toBeUndefined();

    expect(linkedInClient.post).not.toHaveBeenCalled();
    expect(authClient.invalidateToken).toHaveBeenCalledWith(
      "user-1",
      Platform.LINKEDIN,
      "token-abc",
    );
    expect(publishStatusUpdate).toHaveBeenCalledWith(tokenDeadUpdate);
  });
});

describe("linkedInHandler: post failures", () => {
  it.each([500, 502, 504])(
    "throws UnknownOutcomeError on a %i, since the post may have gone live",
    async (status) => {
      linkedInClient.post.mockRejectedValue(new JobError("server error", status));

      await expect(handle(textJob)).rejects.toBeInstanceOf(UnknownOutcomeError);
      expect(linkedInClient.post).toHaveBeenCalledTimes(1);
      expect(publishStatusUpdate).not.toHaveBeenCalled();
    },
  );

  it("throws UnknownOutcomeError when the request times out", async () => {
    linkedInClient.post.mockRejectedValue(
      new DOMException("The operation was aborted due to timeout", "TimeoutError"),
    );

    await expect(handle(textJob)).rejects.toBeInstanceOf(UnknownOutcomeError);
    expect(linkedInClient.post).toHaveBeenCalledTimes(1);
  });

  it("rethrows a JobError LinkedIn clearly rejected, like a 422", async () => {
    const error = new JobError("unprocessable", 422);
    linkedInClient.post.mockRejectedValue(error);

    await expect(handle(textJob)).rejects.toBe(error);
    expect(publishStatusUpdate).not.toHaveBeenCalled();
  });

  it("throws StatusSyncError when the post went live but saving SUCCEEDED failed", async () => {
    publishStatusUpdate.mockRejectedValue(new Error("broker down"));

    await expect(handle(textJob)).rejects.toBeInstanceOf(StatusSyncError);
    expect(linkedInClient.post).toHaveBeenCalledTimes(1);
  });
});
