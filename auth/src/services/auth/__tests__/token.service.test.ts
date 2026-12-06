import jwt, { type JwtPayload } from "jsonwebtoken";
import { buildTokenService } from "../token.service";
import { ACCESS_TOKEN_TTL_MS } from "../../../config/tokens";

const tokenService = buildTokenService("test-secret");

describe("tokenService.hashRefreshToken", () => {
  it("gives the same hash for the same token", () => {
    expect(tokenService.hashRefreshToken("abc")).toBe(
      tokenService.hashRefreshToken("abc"),
    );
  });

  it("gives different hashes for different tokens", () => {
    expect(tokenService.hashRefreshToken("abc")).not.toBe(
      tokenService.hashRefreshToken("abd"),
    );
  });
});

describe("tokenService.generateRefreshToken", () => {
  it("gives a different token on each call", () => {
    expect(tokenService.generateRefreshToken()).not.toBe(
      tokenService.generateRefreshToken(),
    );
  });
});

describe("tokenService.sign", () => {
  it("expires access tokens after 15 minutes", () => {
    const token = tokenService.sign("user-123", "a@b.com");
    const { exp, iat } = jwt.decode(token) as JwtPayload;

    expect(exp! - iat!).toBe(ACCESS_TOKEN_TTL_MS / 1000);
  });
});
