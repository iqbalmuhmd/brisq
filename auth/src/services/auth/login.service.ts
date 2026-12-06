import { BadRequestError, UnauthorizedError } from "@brisq/common";
import { buildUserRepository } from "../../repositories/auth/user.repository";
import { buildSessionRepository } from "../../repositories/session/session.repository";
import { buildTokenService } from "./token.service";
import { REFRESH_TOKEN_TTL_MS } from "../../config/tokens";
import bcrypt from "bcryptjs";

type UserRepository = ReturnType<typeof buildUserRepository>;
type SessionRepository = ReturnType<typeof buildSessionRepository>;
type TokenService = ReturnType<typeof buildTokenService>;

export function buildLoginService(
  userRepository: UserRepository,
  tokenService: TokenService,
  sessionRepository: SessionRepository,
) {
  return async (email: string, password: string) => {
    if (!email || !password)
      throw new BadRequestError("email and password required");

    const user = await userRepository.findByEmail(email.trim().toLowerCase());

    if (!user) throw new UnauthorizedError("Invalid credentials");

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw new UnauthorizedError("Invalid credentials");

    const refreshToken = tokenService.generateRefreshToken();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    await sessionRepository.createSession(
      user.id,
      tokenService.hashRefreshToken(refreshToken),
      expiresAt,
    );

    const accessToken = tokenService.sign(user.id, user.email);

    return {
      accessToken,
      refreshToken,
      userId: user.id,
      email: user.email,
      name: user.name,
    };
  };
}
