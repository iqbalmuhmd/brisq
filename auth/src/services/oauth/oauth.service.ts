import crypto from "crypto";
import { buildTokenRepository } from "../../repositories/token/token.repository";
import { ForbiddenError, NotFoundError, Platform } from "@brisq/common";
import { OAuthProvider } from "./providers/types";

type TokenRepository = ReturnType<typeof buildTokenRepository>;

function isTokenLive<
  T extends { expiresAt: Date | null; revokedAt: Date | null },
>(token: T | null): token is T {
  return (
    token !== null &&
    !token.revokedAt &&
    (token.expiresAt === null || token.expiresAt > new Date())
  );
}

export function buildOAuthService(
  providers: Record<Platform, OAuthProvider>,
  tokenRepository: TokenRepository,
) {
  return {
    buildAuthUrl(platform: Platform) {
      const state = crypto.randomBytes(16).toString("hex");

      return { url: providers[platform].buildAuthUrl(state), state };
    },

    // A repeated callback (double click, refresh, back button) fails because
    // the state cookie is gone or the code was already used. If the first hit
    // already saved a live token, report success instead of an error.
    async completeCallback(input: {
      platform: Platform;
      code: string;
      state: string;
      storedState: string | undefined;
      userId: string;
    }) {
      const { platform, code, state, storedState, userId } = input;

      try {
        if (!storedState || state !== storedState) {
          throw new ForbiddenError("Invalid state parameter");
        }

        const token = await providers[platform].exchangeCode(code);

        await tokenRepository.upsertToken(
          userId,
          platform,
          token.accessToken,
          token.refreshToken,
          token.accountId,
          token.expiresAt,
        );

        return { duplicate: false };
      } catch (error) {
        let savedToken;
        try {
          savedToken = await tokenRepository.getToken(userId, platform);
        } catch {
          throw error;
        }

        if (isTokenLive(savedToken)) return { duplicate: true };
        throw error;
      }
    },

    async getValidToken(userId: string, platform: Platform) {
      const token = await tokenRepository.getToken(userId, platform);

      if (!isTokenLive(token)) {
        throw new NotFoundError(`${platform} token missing or expired`);
      }

      return {
        accessToken: token.accessToken,
        accountId: token.accountId,
      };
    },

    async getTokenStatus(userId: string, platform: Platform) {
      const token = await tokenRepository.getToken(userId, platform);

      if (!token) return { status: "not_connected" as const };
      if (token.revokedAt) return { status: "revoked" as const };
      if (!isTokenLive(token)) return { status: "expired" as const };

      return { status: "connected" as const, expiresAt: token.expiresAt };
    },

    async invalidateToken(
      userId: string,
      platform: Platform,
      accessToken: string,
    ) {
      await tokenRepository.invalidateToken(userId, platform, accessToken);
    },

    async disconnect(userId: string, platform: Platform) {
      const token = await tokenRepository.getToken(userId, platform);

      if (!token) return { revoked: true };

      let needsRevoke = isTokenLive(token);
      let reason: string | undefined;

      for (let attempt = 1; attempt <= 2 && needsRevoke; attempt++) {
        try {
          await providers[platform].revokeToken(token.accessToken);
          needsRevoke = false;
          reason = undefined;
        } catch (error) {
          // Best effort: disconnecting must not depend on the provider.
          reason = error instanceof Error ? error.message : String(error);
        }
      }

      // Delete our copy even if the revoke failed. The user asked us to stop,
      // and a token we no longer use is only a risk to keep.
      await tokenRepository.deleteToken(userId, platform);

      return { revoked: !needsRevoke, reason };
    },
  };
}
