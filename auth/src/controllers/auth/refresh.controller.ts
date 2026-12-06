import { Request, Response } from "express";
import { ApiResponse } from "@brisq/common";
import { buildRefreshService } from "../../services/auth/refresh.service";
import {
  REFRESH_COOKIE_NAME,
  TOKEN_COOKIE_NAME,
  tokenCookieOptions,
} from "../../config/cookie";
import { ACCESS_TOKEN_TTL_MS, REFRESH_TOKEN_TTL_MS } from "../../config/tokens";

type RefreshService = ReturnType<typeof buildRefreshService>;

export function buildRefreshController(refreshService: RefreshService) {
  return async (req: Request, res: Response) => {
    const { accessToken, refreshToken } = await refreshService(
      req.cookies?.[REFRESH_COOKIE_NAME],
    );
    res.cookie(TOKEN_COOKIE_NAME, accessToken, {
      ...tokenCookieOptions,
      maxAge: ACCESS_TOKEN_TTL_MS,
    });

    if (refreshToken) {
      res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        ...tokenCookieOptions,
        maxAge: REFRESH_TOKEN_TTL_MS,
      });
    }

    res.status(200).json(new ApiResponse(true, "Session refreshed"));
  };
}
