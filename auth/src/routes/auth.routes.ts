import { Router, RequestHandler } from "express";
import { interServiceMiddleware, userContextMiddleware } from "@brisq/common";

export function buildAuthRouter(deps: {
  registerController: RequestHandler;
  loginController: RequestHandler;
  refreshController: RequestHandler;
  logoutController: RequestHandler;
  meController: RequestHandler;
  oauthStartController: RequestHandler;
  oauthCallbackController: RequestHandler;
  oauthStatusController: RequestHandler;
  oauthDisconnectController: RequestHandler;
  tokenController: RequestHandler;
  invalidateTokenController: RequestHandler;
}) {
  const router = Router();

  router.post("/register", deps.registerController);
  router.post("/login", deps.loginController);
  router.post("/refresh", deps.refreshController);
  router.post("/logout", deps.logoutController);
  router.get(
    "/me",
    interServiceMiddleware,
    userContextMiddleware,
    deps.meController,
  );

  router.get(
    "/oauth/:platform/start",
    interServiceMiddleware,
    userContextMiddleware,
    deps.oauthStartController,
  );
  router.get(
    "/oauth/:platform/callback",
    interServiceMiddleware,
    userContextMiddleware,
    deps.oauthCallbackController,
  );
  router.get(
    "/oauth/:platform/status",
    interServiceMiddleware,
    userContextMiddleware,
    deps.oauthStatusController,
  );
  router.post(
    "/oauth/:platform/disconnect",
    interServiceMiddleware,
    userContextMiddleware,
    deps.oauthDisconnectController,
  );

  router.get("/token/:platform", interServiceMiddleware, deps.tokenController);
  router.post(
    "/token/:platform/invalidate",
    interServiceMiddleware,
    userContextMiddleware,
    deps.invalidateTokenController,
  );

  return router;
}
