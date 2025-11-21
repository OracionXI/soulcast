-- AlterTable
ALTER TABLE "characters" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "characters_isPublic_idx" ON "characters"("isPublic");
