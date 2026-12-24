import { InternalServerError } from "@brisq/common";
import { OAuthProvider } from "./types";

type LinkedInConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

export function buildLinkedInProvider(config: LinkedInConfig): OAuthProvider {
  return {
    buildAuthUrl(state) {
      const params = new URLSearchParams({
        response_type: "code",
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        scope: "openid profile email w_member_social",
        state,
      });

      return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
    },

    async exchangeCode(code) {
      const response = await fetch(
        "https://www.linkedin.com/oauth/v2/accessToken",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            client_id: config.clientId,
            client_secret: config.clientSecret,
            redirect_uri: config.redirectUri,
          }).toString(),
        },
      );

      if (!response.ok) {
        throw new InternalServerError("Failed to exchange authorization code");
      }

      const { access_token, refresh_token, expires_in } = await response.json();

      const userInfoResponse = await fetch(
        "https://api.linkedin.com/v2/userinfo",
        { headers: { Authorization: `Bearer ${access_token}` } },
      );

      if (!userInfoResponse.ok) {
        throw new InternalServerError("Failed to fetch LinkedIn user info");
      }

      const userInfo = await userInfoResponse.json();

      return {
        accessToken: access_token,
        refreshToken: refresh_token ?? null,
        accountId: userInfo.sub,
        expiresAt: new Date(Date.now() + expires_in * 1000),
      };
    },
  };
}
