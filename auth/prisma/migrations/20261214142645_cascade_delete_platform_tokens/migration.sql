-- DropForeignKey
ALTER TABLE "PlatformToken" DROP CONSTRAINT "PlatformToken_userId_fkey";

-- AddForeignKey
ALTER TABLE "PlatformToken" ADD CONSTRAINT "PlatformToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
