import { Request, Response } from "express";
import { ApiResponse, Logger, parsePlatform } from "@brisq/common";
import { buildOAuthService } from "../../services/oauth/oauth.service";

type OAuthService = ReturnType<typeof buildOAuthService>;

export function buildOAuthDisconnectController(
  oauthService: OAuthService,
  logger: Logger,
) {
  return async (req: Request, res: Response) => {
    const platform = parsePlatform(req.params.platform);
    const userId = req.user!.userId;

    const { revoked, reason } = await oauthService.disconnect(userId, platform);

    if (revoked) {
      logger.info("Platform disconnected", { userId, platform });
    } else {
      logger.warn("Platform disconnected without provider confirmation", {
        userId,
        platform,
        reason,
      });
    }

    res
      .status(200)
      .json(new ApiResponse(true, `${platform} disconnected`, { revoked }));
  };
}
