import { Request, Response } from "express";
import { ApiResponse, Logger, parsePlatform } from "@brisq/common";
import { buildOAuthService } from "../../services/oauth/oauth.service";

type OAuthService = ReturnType<typeof buildOAuthService>;

export function buildOAuthStatusController(
  oauthService: OAuthService,
  logger: Logger,
) {
  return async (req: Request, res: Response) => {
    const platform = parsePlatform(req.params.platform);
    const userId = req.user!.userId;

    const status = await oauthService.getTokenStatus(userId, platform);

    logger.info("Token status retrieved", { userId, platform });

    res
      .status(200)
      .json(new ApiResponse(true, "Token status retrieved", status));
  };
}
