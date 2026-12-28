-- AlterEnum
ALTER TYPE "Platform" ADD VALUE 'FACEBOOK';

-- AlterTable
ALTER TABLE "PostPlatformStatus" ADD COLUMN     "platformPostId" TEXT;
