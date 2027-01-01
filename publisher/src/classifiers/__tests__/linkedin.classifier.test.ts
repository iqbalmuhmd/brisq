import { JobError } from "../../errors";
import { classifyLinkedInError } from "../linkedin.classifier";

const timeout = new Error("The operation was aborted due to timeout");

describe("classifyLinkedInError", () => {
  it.each([500, 502, 504])(
    "never retries a %i while creating a post",
    (status) => {
      const err = new JobError("LinkedIn broke", status);

      expect(classifyLinkedInError(err, "CREATE_POST")).toBe("UNKNOWN_OUTCOME");
    },
  );

  it("never retries a timeout while creating a post", () => {
    expect(classifyLinkedInError(timeout, "CREATE_POST")).toBe(
      "UNKNOWN_OUTCOME",
    );
  });

  it.each([500, 502, 504])(
    "retries a %i while uploading an image",
    (status) => {
      const err = new JobError("LinkedIn broke", status);

      expect(classifyLinkedInError(err, "UPLOAD_IMAGE")).toBe("RETRY");
    },
  );

  it("retries a timeout while uploading an image", () => {
    expect(classifyLinkedInError(timeout, "UPLOAD_IMAGE")).toBe("RETRY");
  });

  it.each([429, 503])("retries a %i while creating a post", (status) => {
    const err = new JobError("Try later", status);

    expect(classifyLinkedInError(err, "CREATE_POST")).toBe("RETRY");
  });

  it("treats a 401 as a dead token", () => {
    const err = new JobError("Unauthorized", 401);

    expect(classifyLinkedInError(err, "CREATE_POST")).toBe("DEAD_TOKEN");
  });

  it("treats a rejected post, like a 422, as permanent", () => {
    const err = new JobError("Unprocessable", 422);

    expect(classifyLinkedInError(err, "CREATE_POST")).toBe("PERMANENT");
  });
});
