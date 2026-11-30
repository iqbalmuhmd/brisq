import { Request, Response } from "express";
import { ApiResponse } from "@brisq/common";
import { buildLogoutService } from "../../services/auth/logout.service";
import {
  REFRESH_COOKIE_NAME,
  TOKEN_COOKIE_NAME,
  tokenCookieOptions,
} from "../../config/cookie";

type LogoutService = ReturnType<typeof buildLogoutService>;

export function buildLogoutController(logoutService: LogoutService) {
  return async (req: Request, res: Response) => {
    await logoutService(req.cookies?.[REFRESH_COOKIE_NAME]);

    res.clearCookie(TOKEN_COOKIE_NAME, tokenCookieOptions);
    res.clearCookie(REFRESH_COOKIE_NAME, tokenCookieOptions);
    res.status(200).json(new ApiResponse(true, "Logged out"));
  };
}
