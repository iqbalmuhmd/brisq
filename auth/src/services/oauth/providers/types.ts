export type ProviderToken = {
  accessToken: string;
  refreshToken: string | null;
  accountId: string;
  expiresAt: Date | null;
};

export type OAuthProvider = {
  buildAuthUrl(state: string): string;
  exchangeCode(code: string): Promise<ProviderToken>;
  revokeToken(accessToken: string): Promise<void>;
};
