import { OAuthProvider } from "./types";
import { BadRequestError, InternalServerError } from "@brisq/common";

const API_VERSION = "v27.0";
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`;

type FacebookConfig = {
  appId: string;
  appSecret: string;
  redirectUri: string;
};

type FacebookPage = { id: string; access_token: string };

// Only the codes, because Facebook's message can repeat the token.
async function describeError(response: Response): Promise<string> {
  const { error } = await response.json().catch(() => ({}));
  return `status ${response.status}, code ${error?.code}, subcode ${error?.error_subcode}`;
}

export function buildFacebookProvider(config: FacebookConfig): OAuthProvider {
  async function fetchUserToken(
    grant: Record<string, string>,
  ): Promise<string> {
    const params = new URLSearchParams({
      client_id: config.appId,
      client_secret: config.appSecret,
      ...grant,
    });

    const response = await fetch(
      `${GRAPH_URL}/oauth/access_token?${params.toString()}`,
    );

    if (!response.ok) {
      throw new InternalServerError("Failed to get a Facebook user token");
    }

    const { access_token } = await response.json();
    return access_token;
  }
  return {
    buildAuthUrl(state) {
      const params = new URLSearchParams({
        response_type: "code",
        client_id: config.appId,
        redirect_uri: config.redirectUri,
        scope:
          "pages_show_list,pages_read_engagement,pages_manage_posts,business_management",
        state,
      });

      return `https://www.facebook.com/${API_VERSION}/dialog/oauth?${params.toString()}`;
    },

    async exchangeCode(code) {
      const shortLivedToken = await fetchUserToken({
        code,
        redirect_uri: config.redirectUri,
      });

      const longLivedToken = await fetchUserToken({
        grant_type: "fb_exchange_token",
        fb_exchange_token: shortLivedToken,
      });

      const response = await fetch(
        `${GRAPH_URL}/me/accounts?fields=id,access_token`,
        { headers: { Authorization: `Bearer ${longLivedToken}` } },
      );

      if (!response.ok) {
        throw new InternalServerError("Failed to fetch Facebook Pages");
      }

      const { data: pages }: { data: FacebookPage[] } = await response.json();

      // An empty list is a success response, so nothing else would catch it.
      if (pages.length === 0) {
        throw new BadRequestError(
          "No Facebook Page was selected",
          "NO_PAGE_SELECTED",
        );
      }

      // Picking one ourselves could publish to the wrong Page.
      if (pages.length > 1) {
        throw new BadRequestError(
          "Only one Facebook Page is supported",
          "TOO_MANY_PAGES",
        );
      }

      const [page] = pages;

      return {
        accessToken: page.access_token,
        refreshToken: null,
        accountId: page.id,
        expiresAt: null,
      };
    },

    async revokeToken(accessToken) {
      const appToken = `${config.appId}|${config.appSecret}`;

      const params = new URLSearchParams({
        input_token: accessToken,
        access_token: appToken,
      });

      const tokenInfoResponse = await fetch(
        `${GRAPH_URL}/debug_token?${params.toString()}`,
        { signal: AbortSignal.timeout(3000) },
      );

      if (!tokenInfoResponse.ok) {
        throw new InternalServerError(
          `Failed to look up the Facebook user: ${await describeError(tokenInfoResponse)}`,
        );
      }

      const { data } = await tokenInfoResponse.json();

      const revokeParams = new URLSearchParams({ access_token: appToken });

      const revokeResponse = await fetch(
        `${GRAPH_URL}/${data.user_id}/permissions?${revokeParams.toString()}`,
        { method: "DELETE", signal: AbortSignal.timeout(3000) },
      );

      if (!revokeResponse.ok) {
        throw new InternalServerError(
          `Facebook did not revoke access: ${await describeError(revokeResponse)}`,
        );
      }
    },
  };
}
