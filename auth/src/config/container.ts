import prisma from "./db";
import { buildUserRepository } from "../repositories/auth/user.repository";
import { buildTokenRepository } from "../repositories/token/token.repository";
import { buildSessionRepository } from "../repositories/session/session.repository";
import { buildRegisterService } from "../services/auth/register.service";
import { buildTokenService } from "../services/auth/token.service";
import { buildLoginService } from "../services/auth/login.service";
import { buildRefreshService } from "../services/auth/refresh.service";
import { buildLogoutService } from "../services/auth/logout.service";
import { buildMeService } from "../services/auth/me.service";
import { buildOAuthService } from "../services/oauth/oauth.service";
import { buildLinkedInProvider } from "../services/oauth/providers/linkedin.provider";
import { buildFacebookProvider } from "../services/oauth/providers/facebook.provider";
import { buildRegisterController } from "../controllers/auth/register.controller";
import { buildLoginController } from "../controllers/auth/login.controller";
import { buildRefreshController } from "../controllers/auth/refresh.controller";
import { buildLogoutController } from "../controllers/auth/logout.controller";
import { buildMeController } from "../controllers/auth/me.controller";
import { buildOAuthStartController } from "../controllers/oauth/start.controller";
import { buildOAuthCallbackController } from "../controllers/oauth/callback.controller";
import { buildOAuthStatusController } from "../controllers/oauth/status.controller";
import { buildOAuthDisconnectController } from "../controllers/oauth/disconnect.controller";
import { buildTokenController } from "../controllers/oauth/token.controller";
import { buildInvalidateTokenController } from "../controllers/oauth/invalidateToken.controller";
import { config } from "./env";
import { buildLogger, Platform } from "@brisq/common";

const userRepository = buildUserRepository(prisma);
const tokenService = buildTokenService(config.jwt.secret);
const tokenRepository = buildTokenRepository(prisma);
const sessionRepository = buildSessionRepository(prisma);

const registerService = buildRegisterService(userRepository);
const loginService = buildLoginService(
  userRepository,
  tokenService,
  sessionRepository,
);
const refreshService = buildRefreshService(
  sessionRepository,
  userRepository,
  tokenService,
);
const logoutService = buildLogoutService(sessionRepository, tokenService);
const meService = buildMeService(userRepository);

const oauthProviders = {
  [Platform.LINKEDIN]: buildLinkedInProvider(config.linkedin),
  [Platform.FACEBOOK]: buildFacebookProvider(config.facebook),
};
const oauthService = buildOAuthService(oauthProviders, tokenRepository);

const logger = buildLogger("auth-service");

export const registerController = buildRegisterController(
  registerService,
  logger,
);
export const loginController = buildLoginController(loginService, logger);
export const refreshController = buildRefreshController(refreshService);
export const logoutController = buildLogoutController(logoutService);
export const meController = buildMeController(meService);

export const oauthStartController = buildOAuthStartController(
  oauthService,
  logger,
);
export const oauthCallbackController = buildOAuthCallbackController(
  oauthService,
  logger,
);
export const oauthStatusController = buildOAuthStatusController(
  oauthService,
  logger,
);
export const oauthDisconnectController = buildOAuthDisconnectController(
  oauthService,
  logger,
);
export const tokenController = buildTokenController(oauthService, logger);
export const invalidateTokenController = buildInvalidateTokenController(
  oauthService,
  logger,
);

export { logger };
