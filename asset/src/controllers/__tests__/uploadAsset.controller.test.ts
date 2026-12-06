import { Request, Response } from "express";
import { BadRequestError } from "@brisq/common";
import { buildUploadAssetController } from "../uploadAsset.controller";

const uploadAssetService = jest.fn();
const controller = buildUploadAssetController(uploadAssetService);

function fakeResponse() {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  return res;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("uploadAssetController", () => {
  it("rejects a request with no file", async () => {
    const req = { user: { userId: "user-1", email: "" } } as unknown as Request;

    await expect(
      controller(req, fakeResponse() as unknown as Response),
    ).rejects.toThrow(BadRequestError);
    expect(uploadAssetService).not.toHaveBeenCalled();
  });

  it("uploads the file for the user and returns its key", async () => {
    uploadAssetService.mockResolvedValue({ key: "uploads/user-1/a.png" });
    const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    const req = {
      file: { buffer },
      user: { userId: "user-1", email: "" },
    } as unknown as Request;
    const res = fakeResponse();

    await controller(req, res as unknown as Response);

    expect(uploadAssetService).toHaveBeenCalledWith(buffer, "user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ data: { key: "uploads/user-1/a.png" } }),
    );
  });
});
