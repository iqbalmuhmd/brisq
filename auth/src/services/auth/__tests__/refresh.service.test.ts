import { UnauthorizedError } from "@brisq/common";
import { buildRefreshService } from "../refresh.service";
import { REFRESH_TOKEN_TTL_MS } from "../../../config/tokens";
import { mockSessionRepository, mockUserRepository, mockTokenService } from ".";

const refresh = buildRefreshService(
  mockSessionRepository,
  mockUserRepository,
  mockTokenService,
);

function makeSession(overrides = {}) {
  return {
    id: "session-1",
    userId: "user-123",
    tokenHash: "hash-of-old-token",
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    replacedAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}

const secondsAgo = (s: number) => new Date(Date.now() - s * 1000);

beforeEach(() => {
  jest.clearAllMocks();
  mockTokenService.hashRefreshToken.mockImplementation(
    (t: string) => `hash-of-${t}`,
  );
  mockTokenService.generateRefreshToken.mockReturnValue("new-token");
  mockTokenService.sign.mockReturnValue("access-token");
  mockUserRepository.findById.mockResolvedValue({
    id: "user-123",
    email: "a@b.com",
  });
});

describe("refreshService: rejects", () => {
  it("rejects a missing token", async () => {
    await expect(refresh(undefined)).rejects.toThrow(UnauthorizedError);
  });

  it("rejects an unknown token", async () => {
    mockSessionRepository.findByTokenHash.mockResolvedValue(null);
    await expect(refresh("old-token")).rejects.toThrow(UnauthorizedError);
  });

  it("rejects an expired session", async () => {
    mockSessionRepository.findByTokenHash.mockResolvedValue(
      makeSession({ expiresAt: secondsAgo(1) }),
    );
    await expect(refresh("old-token")).rejects.toThrow(UnauthorizedError);
  });

  it("rejects a session revoked by logout", async () => {
    mockSessionRepository.findByTokenHash.mockResolvedValue(
      makeSession({ revokedAt: secondsAgo(1) }),
    );
    await expect(refresh("old-token")).rejects.toThrow(UnauthorizedError);
  });

  it("rejects when the user no longer exists", async () => {
    mockSessionRepository.findByTokenHash.mockResolvedValue(makeSession());
    mockUserRepository.findById.mockResolvedValue(null);
    await expect(refresh("old-token")).rejects.toThrow(UnauthorizedError);
  });
});

describe("refreshService: grace period", () => {
  it("gives an access token only, within 30s of rotation", async () => {
    mockSessionRepository.findByTokenHash.mockResolvedValue(
      makeSession({ revokedAt: secondsAgo(5), replacedAt: secondsAgo(5) }),
    );

    await expect(refresh("old-token")).resolves.toEqual({
      accessToken: "access-token",
      refreshToken: null,
    });
    expect(mockSessionRepository.rotateSession).not.toHaveBeenCalled();
  });

  it("rejects 30s or more after rotation", async () => {
    mockSessionRepository.findByTokenHash.mockResolvedValue(
      makeSession({ revokedAt: secondsAgo(31), replacedAt: secondsAgo(31) }),
    );
    await expect(refresh("old-token")).rejects.toThrow(UnauthorizedError);
  });
});

describe("refreshService: rotation", () => {
  it("rotates an alive session", async () => {
    mockSessionRepository.findByTokenHash.mockResolvedValue(makeSession());
    mockSessionRepository.rotateSession.mockResolvedValue({ id: "session-2" });

    await expect(refresh("old-token")).resolves.toEqual({
      accessToken: "access-token",
      refreshToken: "new-token",
    });

    const [oldId, userId, newHash, expiresAt] =
      mockSessionRepository.rotateSession.mock.calls[0];
    expect(oldId).toBe("session-1");
    expect(userId).toBe("user-123");
    expect(newHash).toBe("hash-of-new-token");
    expect(expiresAt.getTime() - Date.now()).toBeGreaterThan(
      REFRESH_TOKEN_TTL_MS - 5000,
    );
  });

  it("falls back to grace when another refresh won the race", async () => {
    mockSessionRepository.findByTokenHash
      .mockResolvedValueOnce(makeSession())
      .mockResolvedValueOnce(
        makeSession({ revokedAt: new Date(), replacedAt: new Date() }),
      );
    mockSessionRepository.rotateSession.mockResolvedValue(null);

    await expect(refresh("old-token")).resolves.toEqual({
      accessToken: "access-token",
      refreshToken: null,
    });
  });

  it("rejects when a logout won the race", async () => {
    mockSessionRepository.findByTokenHash
      .mockResolvedValueOnce(makeSession())
      .mockResolvedValueOnce(makeSession({ revokedAt: new Date() }));
    mockSessionRepository.rotateSession.mockResolvedValue(null);

    await expect(refresh("old-token")).rejects.toThrow(UnauthorizedError);
  });
});
