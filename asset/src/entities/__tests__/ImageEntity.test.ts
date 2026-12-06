import { BadRequestError } from "@brisq/common";
import { detectImageType } from "../ImageEntity";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d]);

describe("detectImageType", () => {
  it("recognises a JPEG by its first bytes", () => {
    expect(detectImageType(JPEG)).toBe("jpg");
  });

  it("recognises a PNG by its first bytes", () => {
    expect(detectImageType(PNG)).toBe("png");
  });

  it("rejects other file types, like a GIF", () => {
    expect(() => detectImageType(Buffer.from("GIF89a"))).toThrow(BadRequestError);
  });

  it("rejects an empty file", () => {
    expect(() => detectImageType(Buffer.alloc(0))).toThrow(BadRequestError);
  });
});
