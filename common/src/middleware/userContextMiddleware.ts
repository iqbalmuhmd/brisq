import { Request, Response, NextFunction } from "express";

export function userContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const userId = req.headers["x-user-id"];
  const email = req.headers["x-user-email"];

  if (typeof userId !== "string" || userId.length === 0) {
    return next(
      new Error("Missing user context: x-user-id header not set by the gateway"),
    );
  }

  req.user = {
    userId,
    email: typeof email === "string" ? email : "",
  };

  next();
}
