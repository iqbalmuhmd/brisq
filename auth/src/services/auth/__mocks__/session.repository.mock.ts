export const mockSessionRepository = {
  createSession: jest.fn(),
  findByTokenHash: jest.fn(),
  rotateSession: jest.fn(),
  revokeSession: jest.fn(),
};
