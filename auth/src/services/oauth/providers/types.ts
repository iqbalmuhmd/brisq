export type ProviderToken = {
  accessToken: string;
  refreshToken: string | null;
  accountId: string;
  expiresAt: Date;
};

export type OAuthProvider = {
  buildAuthUrl(state: string): string;
  exchangeCode(code: string): Promise<ProviderToken>;
  revokeToken(accessToken: string): Promise<void>;
};
