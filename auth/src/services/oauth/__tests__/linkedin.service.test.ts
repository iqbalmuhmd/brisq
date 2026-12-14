import { buildLinkedInService } from "../linkedin.service";
import { mockTokenRepository } from ".";
import {
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  Platform,
} from "@brisq/common";

const fakeConfig = {
  clientId: "test-client-id",
  clientSecret: "test-client-secret",
  redirectUri: "http://localhost:8000/api/auth/linkedin/callback",
};

const linkedinService = buildLinkedInService(fakeConfig, mockTokenRepository);

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(global, "fetch").mockResolvedValue({} as Response);
});

describe("buildAuthUrl", () => {
  it("builds a LinkedIn auth URL with the correct query parameters", () => {
    const { url, state } = linkedinService.buildAuthUrl();

    const authUrl = new URL(url);

    expect(authUrl.origin).toBe("https://www.linkedin.com");
    expect(authUrl.pathname).toBe("/oauth/v2/authorization");

    expect(authUrl.searchParams.get("client_id")).toBe(fakeConfig.clientId);
    expect(authUrl.searchParams.get("response_type")).toBe("code");
    expect(authUrl.searchParams.get("redirect_uri")).toBe(
      fakeConfig.redirectUri,
    );
    expect(authUrl.searchParams.get("scope")).toBe(
      "openid profile email w_member_social",
    );
    expect(authUrl.searchParams.get("state")).toBe(state);
  });
});

describe("getValidToken", () => {
  it("throws NotFoundError when there is no token", async () => {
    mockTokenRepository.getToken.mockResolvedValue(null);

    await expect(
      linkedinService.getValidToken("user-123", Platform.LINKEDIN),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError when the token is expired", async () => {
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "old-token",
      expiresAt: new Date(Date.now() - 60 * 60 * 1000),
    });

    await expect(
      linkedinService.getValidToken("user-123", Platform.LINKEDIN),
    ).rejects.toThrow(NotFoundError);
  });

  it("returns the access token and person urn when the token is valid", async () => {
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "valid-token",
      linkedInPersonUrn: "urn-123",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const result = await linkedinService.getValidToken(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({
      accessToken: "valid-token",
      personUrn: "urn-123",
    });
  });
});

describe("getTokenStatus", () => {
  it("returns not_connected when there is no token", async () => {
    mockTokenRepository.getToken.mockResolvedValue(null);

    const result = await linkedinService.getTokenStatus(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({ status: "not_connected" });
  });

  it("returns expired when the token is expired", async () => {
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "old-token",
      expiresAt: new Date(Date.now() - 60 * 60 * 1000),
    });

    const result = await linkedinService.getTokenStatus(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({ status: "expired" });
  });

  it("returns connected with expiresAt when a token exists", async () => {
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    mockTokenRepository.getToken.mockResolvedValue({
      accessToken: "valid-token",
      expiresAt,
    });

    const result = await linkedinService.getTokenStatus(
      "user-123",
      Platform.LINKEDIN,
    );

    expect(result).toEqual({ status: "connected", expiresAt });
  });
});

describe("invalidateToken", () => {
  it("passes user, platform and token to the repository", async () => {
    await linkedinService.invalidateToken(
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

describe("handleCallback", () => {
  it("exchanges the code and saves the token on success", async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "the-access-token",
          refresh_token: "the-refresh-token",
          expires_in: 3600,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ sub: "person-123" }),
      });

    await linkedinService.handleCallback("auth-code", "user-123");

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(mockTokenRepository.upsertToken).toHaveBeenCalledWith(
      "user-123",
      Platform.LINKEDIN,
      "the-access-token",
      "the-refresh-token",
      "person-123",
      expect.any(Date),
    );
  });

  it("throws and does not save a token when LinkedIn responds with an error", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });

    await expect(
      linkedinService.handleCallback("auth-code", "user-123"),
    ).rejects.toThrow(InternalServerError);

    expect(mockTokenRepository.upsertToken).not.toHaveBeenCalled();
  });
});

describe("completeCallback", () => {
  const liveToken = {
    accessToken: "saved-token",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  };
  const expiredToken = {
    accessToken: "old-token",
    expiresAt: new Date(Date.now() - 60 * 60 * 1000),
  };

  const input = {
    code: "auth-code",
    state: "state-1",
    storedState: "state-1",
    userId: "user-123",
  };

  function mockSuccessfulExchange() {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "the-access-token",
          refresh_token: "the-refresh-token",
          expires_in: 3600,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ sub: "person-123" }),
      });
  }

  it("saves the token and is not a duplicate on a fresh callback", async () => {
    mockSuccessfulExchange();

    const result = await linkedinService.completeCallback(input);

    expect(result).toEqual({ duplicate: false });
    expect(mockTokenRepository.upsertToken).toHaveBeenCalledTimes(1);
  });

  it("treats a state mismatch as a duplicate when a live token exists, without exchanging the code", async () => {
    mockTokenRepository.getToken.mockResolvedValue(liveToken);

    const result = await linkedinService.completeCallback({
      ...input,
      storedState: undefined,
    });

    expect(result).toEqual({ duplicate: true });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(mockTokenRepository.upsertToken).not.toHaveBeenCalled();
  });

  it("treats a failed exchange as a duplicate when a live token exists", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    mockTokenRepository.getToken.mockResolvedValue(liveToken);

    const result = await linkedinService.completeCallback(input);

    expect(result).toEqual({ duplicate: true });
    expect(mockTokenRepository.upsertToken).not.toHaveBeenCalled();
  });

  it("rethrows the original error when the exchange fails and there is no token", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    mockTokenRepository.getToken.mockResolvedValue(null);

    await expect(linkedinService.completeCallback(input)).rejects.toThrow(
      InternalServerError,
    );
  });

  it("rethrows the original error when the exchange fails and the token is expired", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    mockTokenRepository.getToken.mockResolvedValue(expiredToken);

    await expect(linkedinService.completeCallback(input)).rejects.toThrow(
      InternalServerError,
    );
  });

  it("throws ForbiddenError on a state mismatch when there is no token", async () => {
    mockTokenRepository.getToken.mockResolvedValue(null);

    await expect(
      linkedinService.completeCallback({ ...input, state: "forged" }),
    ).rejects.toThrow(ForbiddenError);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rethrows the original error when the token lookup itself fails", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    mockTokenRepository.getToken.mockRejectedValue(new Error("db down"));

    await expect(linkedinService.completeCallback(input)).rejects.toThrow(
      InternalServerError,
    );
  });
});
