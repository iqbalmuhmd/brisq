import { InternalServerError } from "@brisq/common";
import { buildLinkedInProvider } from "../providers/linkedin.provider";

const fakeConfig = {
  clientId: "test-client-id",
  clientSecret: "test-client-secret",
  redirectUri: "http://localhost:8000/api/auth/linkedin/callback",
};

const linkedinProvider = buildLinkedInProvider(fakeConfig);

const tokenResponse = {
  ok: true,
  json: async () => ({
    access_token: "the-access-token",
    refresh_token: "the-refresh-token",
    expires_in: 3600,
  }),
};

let fetchMock: jest.SpyInstance;

beforeEach(() => {
  fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({} as Response);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("buildAuthUrl", () => {
  it("builds a LinkedIn auth URL with the correct query parameters", () => {
    const authUrl = new URL(linkedinProvider.buildAuthUrl("state-1"));

    expect(authUrl.origin).toBe("https://www.linkedin.com");
    expect(authUrl.pathname).toBe("/oauth/v2/authorization");
    expect(Object.fromEntries(authUrl.searchParams)).toEqual({
      response_type: "code",
      client_id: fakeConfig.clientId,
      redirect_uri: fakeConfig.redirectUri,
      scope: "openid profile email w_member_social",
      state: "state-1",
    });
  });
});

describe("exchangeCode", () => {
  it("exchanges the code and returns the token with the account id", async () => {
    const now = 1_800_000_000_000;
    jest.spyOn(Date, "now").mockReturnValue(now);
    fetchMock.mockResolvedValueOnce(tokenResponse).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ sub: "person-123" }),
    });

    const token = await linkedinProvider.exchangeCode("auth-code");

    expect(token).toEqual({
      accessToken: "the-access-token",
      refreshToken: "the-refresh-token",
      accountId: "person-123",
      expiresAt: new Date(now + 3600 * 1000),
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [tokenUrl, tokenRequest] = fetchMock.mock.calls[0];
    expect(tokenUrl).toBe("https://www.linkedin.com/oauth/v2/accessToken");
    expect(Object.fromEntries(new URLSearchParams(tokenRequest.body))).toEqual({
      grant_type: "authorization_code",
      code: "auth-code",
      client_id: fakeConfig.clientId,
      client_secret: fakeConfig.clientSecret,
      redirect_uri: fakeConfig.redirectUri,
    });

    const [userInfoUrl, userInfoRequest] = fetchMock.mock.calls[1];
    expect(userInfoUrl).toBe("https://api.linkedin.com/v2/userinfo");
    expect(userInfoRequest.headers.Authorization).toBe(
      "Bearer the-access-token",
    );
  });

  it("throws when LinkedIn rejects the code", async () => {
    fetchMock.mockResolvedValue({ ok: false });

    const exchange = linkedinProvider.exchangeCode("auth-code");

    await expect(exchange).rejects.toThrow(InternalServerError);
    await expect(exchange).rejects.toThrow(
      "Failed to exchange authorization code",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws when the /userinfo call fails", async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse)
      .mockResolvedValueOnce({ ok: false });

    const exchange = linkedinProvider.exchangeCode("auth-code");

    await expect(exchange).rejects.toThrow(InternalServerError);
    await expect(exchange).rejects.toThrow(
      "Failed to fetch LinkedIn user info",
    );
  });
});

describe("revokeToken", () => {
  it("sends the client id, secret and token to LinkedIn", async () => {
    fetchMock.mockResolvedValue({ ok: true });

    await linkedinProvider.revokeToken("the-access-token");

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [revokeUrl, revokeRequest] = fetchMock.mock.calls[0];
    expect(revokeUrl).toBe("https://www.linkedin.com/oauth/v2/revoke");
    expect(revokeRequest.method).toBe("POST");
    expect(Object.fromEntries(new URLSearchParams(revokeRequest.body))).toEqual(
      {
        client_id: fakeConfig.clientId,
        client_secret: fakeConfig.clientSecret,
        token: "the-access-token",
      },
    );
  });

  it("throws when LinkedIn doesn't answer ok", async () => {
    fetchMock.mockResolvedValue({ ok: false });

    const revoke = linkedinProvider.revokeToken("the-access-token");

    await expect(revoke).rejects.toThrow(InternalServerError);
    await expect(revoke).rejects.toThrow("LinkedIn did not revoke the token");
  });
});
