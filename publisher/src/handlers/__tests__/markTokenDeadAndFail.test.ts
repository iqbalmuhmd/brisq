import { IJobPayload, Platform } from "@brisq/common";
import { markTokenDeadAndFail } from "../markTokenDeadAndFail";

type AuthClient = Parameters<typeof markTokenDeadAndFail>[1];

const authClient = { invalidateToken: jest.fn() };
const publishStatusUpdate = jest.fn();

const job: IJobPayload = {
  jobId: "job-1",
  postId: "post-1",
  userId: "user-1",
  platform: Platform.LINKEDIN,
  content: "Hello LinkedIn",
};

const failedUpdate = {
  postId: "post-1",
  platform: Platform.LINKEDIN,
  status: "FAILED",
  errorCode: "ACCESS_TOKEN_DEAD",
  errorMessage: expect.any(String),
};

function run(deadToken?: string) {
  return markTokenDeadAndFail(
    publishStatusUpdate,
    authClient as unknown as AuthClient,
    job,
    deadToken,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
  authClient.invalidateToken.mockResolvedValue(undefined);
  publishStatusUpdate.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("markTokenDeadAndFail", () => {
  it("invalidates the dead token and marks the post FAILED", async () => {
    await run("token-abc");

    expect(authClient.invalidateToken).toHaveBeenCalledWith(
      "user-1",
      Platform.LINKEDIN,
      "token-abc",
    );
    expect(publishStatusUpdate).toHaveBeenCalledWith(failedUpdate);
  });

  it("skips invalidating when there is no token, and still fails the post", async () => {
    await run();

    expect(authClient.invalidateToken).not.toHaveBeenCalled();
    expect(publishStatusUpdate).toHaveBeenCalledWith(failedUpdate);
  });

  it("still marks the post FAILED when invalidating the token fails", async () => {
    authClient.invalidateToken.mockRejectedValue(new Error("auth down"));

    await run("token-abc");

    expect(publishStatusUpdate).toHaveBeenCalledWith(failedUpdate);
  });
});
