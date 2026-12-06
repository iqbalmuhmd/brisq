import express from "express";
import request from "supertest";
import { errorHandler } from "@brisq/common";
import { uploadImage } from "../uploadImage.middleware";

const MAX_BYTES = 5 * 1024 * 1024;

const app = express();
app.post("/upload", uploadImage, (req, res) => {
  res.status(200).json({ size: req.file?.size ?? null });
});
app.use(errorHandler);

describe("uploadImage middleware", () => {
  it("accepts a file at the 5MB limit", async () => {
    const res = await request(app)
      .post("/upload")
      .attach("file", Buffer.alloc(MAX_BYTES), "photo.png");

    expect(res.status).toBe(200);
    expect(res.body.size).toBe(MAX_BYTES);
  });

  it("rejects a file over 5MB with a 400", async () => {
    const res = await request(app)
      .post("/upload")
      .attach("file", Buffer.alloc(MAX_BYTES + 1), "photo.png");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("File too large — max 5MB");
  });
});
