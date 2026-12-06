import { BadRequestError } from "@brisq/common";
import { buildUploadAssetService } from "../uploadAsset.service";

type Storage = Parameters<typeof buildUploadAssetService>[0];

const storage = { putObject: jest.fn() };
const upload = buildUploadAssetService(storage as unknown as Storage);

const KEY_PATTERN =
  /^uploads\/user-1\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png)$/;

beforeEach(() => {
  jest.clearAllMocks();
  storage.putObject.mockResolvedValue(undefined);
});

describe("uploadAssetService", () => {
  it("stores a JPEG under the user's folder with the JPEG content type", async () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

    const { key } = await upload(buffer, "user-1");

    expect(key).toMatch(KEY_PATTERN);
    expect(key.endsWith(".jpg")).toBe(true);
    expect(storage.putObject).toHaveBeenCalledWith(key, buffer, "image/jpeg");
  });

  it("stores a PNG with the PNG content type", async () => {
    const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

    const { key } = await upload(buffer, "user-1");

    expect(key.endsWith(".png")).toBe(true);
    expect(storage.putObject).toHaveBeenCalledWith(key, buffer, "image/png");
  });

  it("rejects a file that isn't a JPEG or PNG without storing it", async () => {
    await expect(upload(Buffer.from("GIF89a"), "user-1")).rejects.toThrow(
      BadRequestError,
    );
    expect(storage.putObject).not.toHaveBeenCalled();
  });
});
