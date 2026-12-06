import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { buildS3Client } from "../s3.client";
import { ImageReadError } from "../../errors";

describe("s3Client.getObject", () => {
  const send = jest.fn();
  const store = buildS3Client({ send } as unknown as S3Client, "test-bucket");

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns the image bytes as a Buffer", async () => {
    send.mockResolvedValue({
      Body: { transformToByteArray: async () => new Uint8Array([1, 2, 3]) },
    });

    const bytes = await store.getObject("uploads/user-1/a.png");
    const command = send.mock.calls[0][0];

    expect(bytes).toEqual(Buffer.from([1, 2, 3]));
    expect(command).toBeInstanceOf(GetObjectCommand);
    expect(command.input).toEqual({
      Bucket: "test-bucket",
      Key: "uploads/user-1/a.png",
    });
  });

  it("throws ImageReadError when S3 returns no body", async () => {
    send.mockResolvedValue({});

    await expect(store.getObject("uploads/user-1/a.png")).rejects.toBeInstanceOf(
      ImageReadError,
    );
  });

  it("wraps an S3 error in ImageReadError and keeps the original as the cause", async () => {
    const s3Error = Object.assign(new Error("The specified key does not exist."), {
      name: "NoSuchKey",
    });
    send.mockRejectedValue(s3Error);

    const error = await store.getObject("uploads/user-1/a.png").catch((err) => err);

    expect(error).toBeInstanceOf(ImageReadError);
    expect(error.message).toContain("NoSuchKey");
    expect(error.cause).toBe(s3Error);
  });
});
