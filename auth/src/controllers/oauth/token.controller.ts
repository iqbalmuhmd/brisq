import { Request, Response } from "express";
import {
  ApiResponse,
  Logger,
  NotFoundError,
  parsePlatform,
} from "@brisq/common";
import { buildOAuthService } from "../../services/oauth/oauth.service";

type OAuthService = ReturnType<typeof buildOAuthService>;

export function buildTokenController(
  oauthService: OAuthService,
  logger: Logger,
) {
  return async (req: Request, res: Response) => {
    const platform = parsePlatform(req.params.platform);
    const userId = req.headers["x-user-id"] as string;

    try {
      const { accessToken, personUrn } = await oauthService.getValidToken(
        userId,
        platform,
      );

      logger.info("Token retrieved for worker", { userId, platform });

      res.status(200).json(
        new ApiResponse(true, "Token retrieved", {
          accessToken,
          personUrn,
          platform,
        }),
      );
    } catch (err) {
      if (err instanceof NotFoundError) {
        logger.info("Dead token for worker", { userId, platform });
        res.status(404).json({
          success: false,
          message: err.message,
          code: "TOKEN_DEAD",
        });
        return;
      }
      throw err;
    }
  };
}
