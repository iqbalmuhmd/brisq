import { S3Client } from "@aws-sdk/client-s3";
import { buildImageSigner } from "../imageSigner";

const client = new S3Client({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "test-access-key",
    secretAccessKey: "test-secret-key",
  },
});
const signer = buildImageSigner(client, "test-bucket");
const key = "uploads/user-1/photo.png";

describe("imageSigner.signImageUrl", () => {
  it("gives the same URL for two times in the same hour", async () => {
    const first = await signer.signImageUrl(key, new Date("2026-12-06T10:05:00Z"));
    const second = await signer.signImageUrl(key, new Date("2026-12-06T10:55:00Z"));

    expect(first).toBe(second);
  });

  it("gives a different URL in a different hour", async () => {
    const first = await signer.signImageUrl(key, new Date("2026-12-06T10:05:00Z"));
    const second = await signer.signImageUrl(key, new Date("2026-12-06T11:05:00Z"));

    expect(first).not.toBe(second);
  });

  it("makes URLs that last 2 hours", async () => {
    const url = await signer.signImageUrl(key, new Date("2026-12-06T10:05:00Z"));

    expect(new URL(url).searchParams.get("X-Amz-Expires")).toBe("7200");
  });
});
