import { Request, Response } from "express";
import { ApiResponse, Logger, parsePlatform } from "@brisq/common";
import { buildOAuthService } from "../../services/oauth/oauth.service";
import { getStateCookieName, stateCookieOptions } from "../../config/cookie";

type OAuthService = ReturnType<typeof buildOAuthService>;

export function buildOAuthStartController(
  oauthService: OAuthService,
  logger: Logger,
) {
  return async (req: Request, res: Response) => {
    const platform = parsePlatform(req.params.platform);

    const { url, state } = oauthService.buildAuthUrl(platform);

    res.cookie(getStateCookieName(platform), state, stateCookieOptions);

    logger.info("OAuth URL generated", { platform });

    res
      .status(200)
      .json(new ApiResponse(true, "Authorization URL generated", { url }));
  };
}
