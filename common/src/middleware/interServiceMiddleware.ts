import { Request, Response, NextFunction } from "express";

export function interServiceMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const secret = req.headers["x-internal-secret"];

  if (!secret || secret !== process.env.INTER_SERVICE_SECRET) {
    return next(
      new Error("Inter-service auth failed: missing or wrong x-internal-secret"),
    );
  }

  next();
}
