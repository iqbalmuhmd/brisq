import { Request, Response, NextFunction } from "express";
import { ApiError } from "../errors";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.code && { code: err.code }),
    });
    return;
  }

  if (err instanceof Error) {
    console.error(
      JSON.stringify({
        name: err.name,
        message: err.message,
        code: "code" in err ? err.code : undefined,
        status: "status" in err ? err.status : undefined,
        stack: err.stack,
      }),
    );
  } else {
    console.error(JSON.stringify({ thrownType: typeof err }));
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}
