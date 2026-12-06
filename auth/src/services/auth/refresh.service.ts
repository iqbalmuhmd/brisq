import { UnauthorizedError } from "@brisq/common";
import { buildSessionRepository } from "../../repositories/session/session.repository";
import { buildUserRepository } from "../../repositories/auth/user.repository";
import { buildTokenService } from "./token.service";
import { GRACE_PERIOD_MS, REFRESH_TOKEN_TTL_MS } from "../../config/tokens";

type SessionRepository = ReturnType<typeof buildSessionRepository>;
type UserRepository = ReturnType<typeof buildUserRepository>;
type TokenService = ReturnType<typeof buildTokenService>;

export function buildRefreshService(
  sessionRepository: SessionRepository,
  userRepository: UserRepository,
  tokenService: TokenService,
) {
  return async (refreshToken: string | undefined) => {
    if (!refreshToken) throw new UnauthorizedError("Invalid session");

    const tokenHash = tokenService.hashRefreshToken(refreshToken);
    const session = await sessionRepository.findByTokenHash(tokenHash);
    if (!session) throw new UnauthorizedError("Invalid session");

    const now = new Date();
    if (session.expiresAt < now) throw new UnauthorizedError("Invalid session");

    if (session.revokedAt && !session.replacedAt)
      throw new UnauthorizedError("Invalid session");

    const user = await userRepository.findById(session.userId);
    if (!user) throw new UnauthorizedError("Invalid session");

    if (session.replacedAt) {
      const sinceRotation = now.getTime() - session.replacedAt.getTime();
      if (sinceRotation >= GRACE_PERIOD_MS)
        throw new UnauthorizedError("Invalid session");

      return {
        accessToken: tokenService.sign(user.id, user.email),
        refreshToken: null,
      };
    }

    const newRefreshToken = tokenService.generateRefreshToken();
    const newTokenHash = tokenService.hashRefreshToken(newRefreshToken);
    const newExpiresAt = new Date(now.getTime() + REFRESH_TOKEN_TTL_MS);

    const newSession = await sessionRepository.rotateSession(
      session.id,
      session.userId,
      newTokenHash,
      newExpiresAt,
    );

    if (!newSession) {
      const latest = await sessionRepository.findByTokenHash(tokenHash);
      if (!latest?.replacedAt) throw new UnauthorizedError("Invalid session");

      return {
        accessToken: tokenService.sign(user.id, user.email),
        refreshToken: null,
      };
    }

    return {
      accessToken: tokenService.sign(user.id, user.email),
      refreshToken: newRefreshToken,
    };
  };
}
