import { Request, Response } from "express";
import { buildLinkedInService } from "../../services/oauth/linkedin.service";
import { ApiResponse, Logger } from "@brisq/common";

type LinkedInService = ReturnType<typeof buildLinkedInService>;

export function buildLinkedInCallbackController(
  linkedInService: LinkedInService,
  logger: Logger,
) {
  return async (req: Request, res: Response) => {
    const { code, state } = req.query as Record<string, string>;
    const storedState: string | undefined = req.cookies.state;

    res.clearCookie("state");

    const { duplicate } = await linkedInService.completeCallback({
      code,
      state,
      storedState,
      userId: req.user!.userId,
    });

    if (duplicate) {
      logger.info("LinkedIn callback treated as duplicate", {
        userId: req.user!.userId,
      });
    }

    res.status(200).json(
      new ApiResponse(true, "LinkedIn connected", {
        status: "connected",
      }),
    );
  };
}
