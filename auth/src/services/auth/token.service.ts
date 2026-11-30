import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import { ACCESS_TOKEN_TTL_MS } from "../../config/tokens";

export function buildTokenService(secret: string) {
  return {
    sign(userId: string, email: string): string {
      return jwt.sign({ userId, email }, secret, {
        expiresIn: ACCESS_TOKEN_TTL_MS / 1000,
      });
    },
    verify(token: string) {
      return jwt.verify(token, secret);
    },
    generateRefreshToken(): string {
      return randomBytes(32).toString("base64url");
    },
    hashRefreshToken(token: string): string {
      return createHash("sha256").update(token).digest("hex");
    },
  };
}
