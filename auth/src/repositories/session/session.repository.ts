import { PrismaClient } from "../../../generated/prisma/client";

export function buildSessionRepository(prisma: PrismaClient) {
  return {
    createSession: async (
      userId: string,
      tokenHash: string,
      expiresAt: Date,
    ) => {
      return prisma.session.create({ data: { userId, tokenHash, expiresAt } });
    },

    findByTokenHash: async (tokenHash: string) => {
      return prisma.session.findUnique({ where: { tokenHash } });
    },

    rotateSession: async (
      oldSessionId: string,
      userId: string,
      newTokenHash: string,
      newExpiresAt: Date,
    ) => {
      return prisma.$transaction(async (tx) => {
        const now = new Date();

        const { count } = await tx.session.updateMany({
          where: { id: oldSessionId, revokedAt: null },
          data: { revokedAt: now, replacedAt: now },
        });

        if (count === 0) return null;

        return tx.session.create({
          data: { userId, tokenHash: newTokenHash, expiresAt: newExpiresAt },
        });
      });
    },

    revokeSession: async (tokenHash: string) => {
      return prisma.session.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
  };
}
