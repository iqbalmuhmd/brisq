/*
  Warnings:

  - You are about to drop the column `linkedInPersonUrn` on the `PlatformToken` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "PlatformToken" DROP COLUMN "linkedInPersonUrn",
ADD COLUMN     "accountId" TEXT,
ALTER COLUMN "expiresAt" DROP NOT NULL;
