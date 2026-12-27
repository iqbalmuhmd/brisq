import { ForbiddenError, NotFoundError, Platform } from "@brisq/common";
import { buildOAuthService } from "../oauth.service";
import { mockTokenRepository } from ".";

const fakeProvider = {
  buildAuthUrl: jest.fn(),
  exchangeCode: jest.fn(),
  revokeToken: jest.fn(),
};

const oauthService = buildOAuthService(
  {
    [Platform.LINKEDIN]: fakeProvider,
    [Platform.FACEBOOK]: fakeProvider,
  },
  mockTokenRepository,
);

const HOUR = 60 * 60 * 1000;

beforeEach(() => {
  jest.resetAllMocks();
});

describe("buildAuthUrl", () => {
  it("passes the state it returns to the provider", () => {
    fakeProvider.buildAuthUrl.mockReturnValue("https://platform.test/allow");

    const { url, state } = oauthService.buildAuthUrl(Platform.LINKEDIN);

    expect(url).toBe("https://platform.test/allow");
    expect(state).toHaveLength(32);
    expect(fakeProvider.buildAuthUrl).toHaveBeenCalledWith(state);
  });
});

describe("completeCallback", () => {
  const input = {
    platform: Platform.LINKEDIN,
    code: "auth-code",
    state: "state-1",
    storedState: "state-1",
    userId: "user-123",
  };
  const newToken = {
    accessToken: "new-token",
    refreshToken: null,
    accountId: "account-1",
    expiresAt: new Date(Date.now() + HOUR),
  };
  const liveToken = { expiresAt: new Date(Date.now() + HOUR) };
  const expiredToken = { expiresAt: new Date(Date.now() - HOUR) };
  const exchangeError = new Error("exchange failed");

  it("saves the provider's token for that user and platform", async () => {
    fakeProvider.exchangeCode.mockResolvedValue(newToken);

    const result = await oauthService.completeCallback(input);

    expect(result).toEqual({ duplicate: false });
    expect(mockTokenRepository.upsertToken).toHaveBeenCalledWith(
      "user-123",
      Platform.LINKEDIN,
      "new-token",
      null,
      "account-1",
      newToken.expiresAt,
    );
  });

  it("rejects a forged state without exchanging the code", async () => {
    mockTokenRepository.getToken.mockResolvedValue(null);

    await expect(
      oauthService.completeCallback({ ...input, state: "forged" }),
    ).rejects.toThrow(ForbiddenError);
    expect(fakeProvider.exchangeCode).not.toHaveBeenCalled();
  });

  it("is a duplicate when the cookie is gone but a live token exists", async () => {
    mockTokenRepository.getToken.mockResolvedValue(liveToken);

    const result = await oauthService.completeCallback({
      ...input,
      storedState: undefined,
    });

    expect(result).toEqual({ duplicate: true });
    expect(fakeProvider.exchangeCode).not.toHaveBeenCalled();
  });

  it("is a duplicate when the exchange fails but a live token exists", async () => {
    fakeProvider.exchangeCode.mockRejectedValue(exchangeError);
    mockTokenRepository.getToken.mockResolvedValue(liveToken);

    const result = await oauthService.completeCallback(input);

    expect(result).toEqual({ duplicate: true });
  });

  it.each([
    ["there is no token", null],
    ["the token is expired", expiredToken],
  ])("rethrows the original error when %s", async (_case, savedToken) => {
    fakeProvider.exchangeCode.mockRejectedValue(exchangeError);
    mockTokenRepository.getToken.mockResolvedValue(savedToken);

    await expect(oauthService.completeCallback(input)).rejects.toBe(
      exchangeError,
    );
  });

  it("rethrows the original error when the token lookup fails too", async () => {
    fakeProvider.exchangeCode.mockRejectedValue(exchangeError);
    mockTokenRepository.getToken.mockRejectedValue(new Error("db down"));

    await expect(oauthService.completeCallback(input)).rejects.toBe(
      exchangeError,
    );
  });
});

describe("getValidToken", () => {
  it("throws NotFoundError when there is no token", async () => {
    mockTokenRepository.getToken.mockResolvedValue(null);

    await expect(
      oauthService.getValidToken("user-123", Platform.LINKEDIN),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError when the token is expired", async () => {
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "old-token",
      expiresAt: new Date(Date.now() - HOUR),
    });

    await expect(
      oauthService.getValidToken("user-123", Platform.LINKEDIN),
    ).rejects.toThrow(NotFoundError);
  });

  it("returns the access token and account id when the token is valid", async () => {
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "valid-token",
      accountId: "account-1",
      expiresAt: new Date(Date.now() + HOUR),
    });

    const result = await oauthService.getValidToken(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({
      accessToken: "valid-token",
      accountId: "account-1",
    });
  });

  it("returns the token when it has no expiry date", async () => {
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "valid-token",
      accountId: "account-1",
      expiresAt: null,
      revokedAt: null,
    });

    const result = await oauthService.getValidToken(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({
      accessToken: "valid-token",
      accountId: "account-1",
    });
  });
});

describe("getTokenStatus", () => {
  it("returns not_connected when there is no token", async () => {
    mockTokenRepository.getToken.mockResolvedValue(null);

    const result = await oauthService.getTokenStatus(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({ status: "not_connected" });
  });

  it("returns expired when the token is expired", async () => {
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "old-token",
      expiresAt: new Date(Date.now() - HOUR),
    });

    const result = await oauthService.getTokenStatus(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({ status: "expired" });
  });

  it("returns connected with expiresAt when a token exists", async () => {
    const expiresAt = new Date(Date.now() + HOUR);
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "valid-token",
      expiresAt,
    });

    const result = await oauthService.getTokenStatus(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({ status: "connected", expiresAt });
  });
});

describe("invalidateToken", () => {
  it("passes user, platform and token to the repository", async () => {
    await oauthService.invalidateToken(
      "user-123",
      Platform.LINKEDIN,
      "dead-token",
    );

    expect(mockTokenRepository.invalidateToken).toHaveBeenCalledWith(
      "user-123",
      Platform.LINKEDIN,
      "dead-token",
    );
  });
});

describe("a revoked token", () => {
  const revokedToken = {
    accessToken: "revoked-token",
    expiresAt: new Date(Date.now() + HOUR),
    revokedAt: new Date(),
  };

  beforeEach(() => {
    mockTokenRepository.getToken.mockResolvedValue(revokedToken);
  });

  it("is reported as revoked", async () => {
    const result = await oauthService.getTokenStatus(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({ status: "revoked" });
  });

  it("is never given to the publisher", async () => {
    await expect(
      oauthService.getValidToken("user-123", Platform.LINKEDIN),
    ).rejects.toThrow(NotFoundError);
  });

  it("does not turn a failed callback into a duplicate", async () => {
    const exchangeError = new Error("exchange failed");
    fakeProvider.exchangeCode.mockRejectedValue(exchangeError);

    await expect(
      oauthService.completeCallback({
        platform: Platform.LINKEDIN,
        code: "auth-code",
        state: "state-1",
        storedState: "state-1",
        userId: "user-123",
      }),
    ).rejects.toBe(exchangeError);
  });
});

describe("disconnect", () => {
  const liveToken = {
    accessToken: "live-token",
    expiresAt: new Date(Date.now() + HOUR),
    revokedAt: null,
  };
  const disconnect = () =>
    oauthService.disconnect("user-123", Platform.LINKEDIN);

  it("revokes a live token once and deletes our copy", async () => {
    mockTokenRepository.getToken.mockResolvedValue(liveToken);

    const result = await disconnect();

    expect(result).toEqual({ revoked: true });
    expect(fakeProvider.revokeToken).toHaveBeenCalledTimes(1);
    expect(fakeProvider.revokeToken).toHaveBeenCalledWith("live-token");
    expect(mockTokenRepository.deleteToken).toHaveBeenCalledWith(
      "user-123",
      Platform.LINKEDIN,
    );
  });

  it("tries again when the first revoke fails", async () => {
    mockTokenRepository.getToken.mockResolvedValue(liveToken);
    fakeProvider.revokeToken
      .mockRejectedValueOnce(new Error("revoke failed"))
      .mockResolvedValueOnce(undefined);

    const result = await disconnect();

    expect(result).toEqual({ revoked: true });
    expect(fakeProvider.revokeToken).toHaveBeenCalledTimes(2);
    expect(mockTokenRepository.deleteToken).toHaveBeenCalledTimes(1);
  });

  it("still deletes our copy when both revokes fail", async () => {
    mockTokenRepository.getToken.mockResolvedValue(liveToken);
    fakeProvider.revokeToken.mockRejectedValue(new Error("revoke failed"));

    const result = await disconnect();

    expect(result).toEqual({ revoked: false, reason: "revoke failed" });
    expect(fakeProvider.revokeToken).toHaveBeenCalledTimes(2);
    expect(mockTokenRepository.deleteToken).toHaveBeenCalledWith(
      "user-123",
      Platform.LINKEDIN,
    );
  });

  it.each([
    ["already revoked", { ...liveToken, revokedAt: new Date() }],
    ["expired", { ...liveToken, expiresAt: new Date(Date.now() - HOUR) }],
  ])(
    "deletes a token that is %s without calling the provider",
    async (_case, deadToken) => {
      mockTokenRepository.getToken.mockResolvedValue(deadToken);

      const result = await disconnect();

      expect(result).toEqual({ revoked: true });
      expect(fakeProvider.revokeToken).not.toHaveBeenCalled();
      expect(mockTokenRepository.deleteToken).toHaveBeenCalledWith(
        "user-123",
        Platform.LINKEDIN,
      );
    },
  );

  it("does nothing when nothing is connected", async () => {
    mockTokenRepository.getToken.mockResolvedValue(null);

    const result = await disconnect();

    expect(result).toEqual({ revoked: true });
    expect(fakeProvider.revokeToken).not.toHaveBeenCalled();
    expect(mockTokenRepository.deleteToken).not.toHaveBeenCalled();
  });
});
