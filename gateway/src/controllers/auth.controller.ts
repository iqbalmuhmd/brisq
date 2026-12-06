import { Request, Response, NextFunction } from "express";
import { config } from "../config/env";
import { toUpstreamError } from "../utils/toUpstreamError";

export async function forwardToAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const url = `${config.auth_service.url}${req.originalUrl}`;
    const hasBody = req.method !== "GET" && req.method !== "HEAD";

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Cookie: req.headers.cookie || "",
    };

    if (req.user) {
      headers["x-internal-secret"] = config.x_internal_secret!;
      headers["X-User-Id"] = req.user.userId;
      headers["X-User-Email"] = req.user.email;
    }

    const response = await fetch(url, {
      method: req.method,
      headers,
      ...(hasBody ? { body: JSON.stringify(req.body) } : {}),
    });

    const data = await response.json();

    const setCookies = response.headers.getSetCookie();
    if (setCookies.length > 0) {
      res.setHeader("set-cookie", setCookies);
    }
    
    res.status(response.status).json(data);
  } catch (error) {
    next(toUpstreamError(error));
  }
}
