import { buildLogoutService } from "../logout.service";
import { mockSessionRepository, mockTokenService } from ".";

const logout = buildLogoutService(mockSessionRepository, mockTokenService);

beforeEach(() => {
  jest.clearAllMocks();
  mockTokenService.hashRefreshToken.mockImplementation(
    (t: string) => `hash-of-${t}`,
  );
});

describe("logoutService", () => {
  it("does nothing without a refresh token cookie", async () => {
    await logout(undefined);

    expect(mockSessionRepository.revokeSession).not.toHaveBeenCalled();
  });

  it("revokes the session by the token's hash", async () => {
    await logout("old-token");

    expect(mockSessionRepository.revokeSession).toHaveBeenCalledWith(
      "hash-of-old-token",
    );
  });
});
