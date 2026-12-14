import { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";
import { ForbiddenError } from "@brisq/common";

export function originSecretCheck(expectedSecret: string) {
  const expected = Buffer.from(expectedSecret);

  return (req: Request, _res: Response, next: NextFunction) => {
    const received = req.headers["x-origin-secret"];

    if (typeof received !== "string") {
      return next(new ForbiddenError());
    }
    const given = Buffer.from(received);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      return next(new ForbiddenError());
    }

    next();
  };
}
