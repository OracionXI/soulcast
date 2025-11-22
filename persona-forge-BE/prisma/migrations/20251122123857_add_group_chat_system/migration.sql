-- CreateEnum
CREATE TYPE "GroupMessageSender" AS ENUM ('USER', 'CHARACTER', 'SYSTEM');

-- CreateTable
CREATE TABLE "group_conversations" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "backgroundUrl" TEXT,
    "userId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "modelId" TEXT,

    CONSTRAINT "group_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "character_conversations" (
    "id" TEXT NOT NULL,
    "conversationHistory" JSONB NOT NULL,
    "groupConversationId" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,

    CONSTRAINT "character_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_messages" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "senderType" "GroupMessageSender" NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "groupConversationId" TEXT NOT NULL,
    "characterId" TEXT,

    CONSTRAINT "group_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "group_conversations_userId_idx" ON "group_conversations"("userId");

-- CreateIndex
CREATE INDEX "group_conversations_groupId_idx" ON "group_conversations"("groupId");

-- CreateIndex
CREATE INDEX "group_conversations_modelId_idx" ON "group_conversations"("modelId");

-- CreateIndex
CREATE INDEX "character_conversations_groupConversationId_idx" ON "character_conversations"("groupConversationId");

-- CreateIndex
CREATE INDEX "character_conversations_characterId_idx" ON "character_conversations"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "character_conversations_groupConversationId_characterId_key" ON "character_conversations"("groupConversationId", "characterId");

-- CreateIndex
CREATE INDEX "group_messages_groupConversationId_idx" ON "group_messages"("groupConversationId");

-- CreateIndex
CREATE INDEX "group_messages_characterId_idx" ON "group_messages"("characterId");

-- CreateIndex
CREATE INDEX "group_messages_timestamp_idx" ON "group_messages"("timestamp");

-- AddForeignKey
ALTER TABLE "group_conversations" ADD CONSTRAINT "group_conversations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_conversations" ADD CONSTRAINT "group_conversations_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_conversations" ADD CONSTRAINT "group_conversations_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "models"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "character_conversations" ADD CONSTRAINT "character_conversations_groupConversationId_fkey" FOREIGN KEY ("groupConversationId") REFERENCES "group_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "character_conversations" ADD CONSTRAINT "character_conversations_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "characters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_messages" ADD CONSTRAINT "group_messages_groupConversationId_fkey" FOREIGN KEY ("groupConversationId") REFERENCES "group_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_messages" ADD CONSTRAINT "group_messages_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "characters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
