import { Request, Response } from "express";
import { ApiResponse, Logger, parsePlatform } from "@brisq/common";
import { buildOAuthService } from "../../services/oauth/oauth.service";
import { getStateCookieName } from "../../config/cookie";

type OAuthService = ReturnType<typeof buildOAuthService>;

export function buildOAuthCallbackController(
  oauthService: OAuthService,
  logger: Logger,
) {
  return async (req: Request, res: Response) => {
    const platform = parsePlatform(req.params.platform);
    const { code, state } = req.query as Record<string, string>;
    const userId = req.user!.userId;

    const cookieName = getStateCookieName(platform);
    const storedState: string | undefined = req.cookies[cookieName];

    res.clearCookie(cookieName);

    const { duplicate } = await oauthService.completeCallback({
      platform,
      code,
      state,
      storedState,
      userId,
    });

    if (duplicate) {
      logger.info("OAuth callback treated as duplicate", { platform, userId });
    }

    res
      .status(200)
      .json(
        new ApiResponse(true, `${platform} connected`, { status: "connected" }),
      );
  };
}
