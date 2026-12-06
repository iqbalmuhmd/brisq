import { buildSessionRepository } from "../../repositories/session/session.repository";
import { buildTokenService } from "./token.service";

type SessionRepository = ReturnType<typeof buildSessionRepository>;
type TokenService = ReturnType<typeof buildTokenService>;

export function buildLogoutService(
  sessionRepository: SessionRepository,
  tokenService: TokenService,
) {
  return async (refreshToken: string | undefined) => {
    if (!refreshToken) return;
    await sessionRepository.revokeSession(
      tokenService.hashRefreshToken(refreshToken),
    );
  };
}
