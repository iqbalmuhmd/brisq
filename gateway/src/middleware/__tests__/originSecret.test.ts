import { Request, Response } from "express";
import { ForbiddenError } from "@brisq/common";
import { originSecretCheck } from "../originSecret";

const SECRET = "test-secret-123";
const middleware = originSecretCheck(SECRET);

// calls the middleware with fake headers and returns the fake `next` so we can check it
const run = (headers: Record<string, string>) => {
  const req = { headers } as unknown as Request;
  const next = jest.fn();
  middleware(req, {} as Response, next);
  return next;
};

describe("originSecretCheck", () => {
  it("rejects a request with no secret header", () => {
    const next = run({});
    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it("rejects a wrong secret of the same length", () => {
    const next = run({ "x-origin-secret": "test-secret-999" });
    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it("rejects a secret of a different length", () => {
    const next = run({ "x-origin-secret": "short" });
    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it("lets the right secret through", () => {
    const next = run({ "x-origin-secret": SECRET });
    expect(next).toHaveBeenCalledWith();
  });
});
