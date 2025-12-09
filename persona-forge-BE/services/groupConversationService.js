import prisma from "../config/database.js";
import { formatMessageWithName } from "../utils/groupMessageUtils.js";
import {
  initializeCharacterConversations,
  buildInitialHistory,
  syncCharacterHistory,
} from "./groupHistoryService.js";
import {
  validateGroupMemberCount,
  validateGroupOwnership,
} from "../utils/groupValidationUtils.js";

/**
 * Service for managing group conversations
 */

/**
 * Fetch group with all necessary relations
 * @param {string} groupId - Group ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Group object with members
 */
export const fetchGroupWithMembers = async (groupId, userId) => {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        include: {
          character: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!group) {
    throw new Error("Group not found");
  }

  validateGroupOwnership(group, userId);
  validateGroupMemberCount(group);

  return group;
};

/**
 * Find existing conversation
 * @param {string} groupId - Group ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} Conversation or null
 */
export const findExistingConversation = async (groupId, userId) => {
  return await prisma.groupConversation.findFirst({
    where: { groupId, userId },
    include: {
      model: true,
      characterConversations: {
        include: {
          character: true,
        },
      },
    },
  });
};

/**
 * Create new group conversation with initialized histories
 * @param {Object} params - Creation parameters
 * @returns {Promise<Object>} Created conversation
 */
export const createGroupConversation = async ({
  userId,
  groupId,
  group,
  personaName,
  personaDescription,
}) => {
  // Get default model
  const defaultModel = await prisma.model.findFirst({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  // Create conversation
  const conversation = await prisma.groupConversation.create({
    data: {
      userId,
      groupId,
      modelId: defaultModel?.id,
    },
    include: {
      model: true,
      characterConversations: true,
    },
  });

  const characters = group.members.map((m) => m.character);

  // Initialize character conversation histories
  await initializeCharacterConversations(
    conversation.id,
    characters,
    group,
    personaName,
    personaDescription
  );

  // Create welcome messages
  await createWelcomeMessages(conversation.id, group.members);

  // Fetch complete conversation
  return await prisma.groupConversation.findUnique({
    where: { id: conversation.id },
    include: {
      model: true,
      characterConversations: {
        include: {
          character: true,
        },
      },
    },
  });
};

/**
 * Create welcome messages for all characters
 * @param {string} conversationId - Conversation ID
 * @param {Array} members - Group members
 */
const createWelcomeMessages = async (conversationId, members) => {
  const welcomePromises = members.map((member) => {
    const formattedWelcome = formatMessageWithName(
      member.character.name,
      member.character.welcomeText
    );

    return prisma.groupMessage.create({
      data: {
        groupConversationId: conversationId,
        content: formattedWelcome,
        senderType: "CHARACTER",
        characterId: member.characterId,
      },
    });
  });

  await Promise.all(welcomePromises);
};

/**
 * Fetch conversation with full relations
 * @param {string} conversationId - Conversation ID
 * @returns {Promise<Object>} Full conversation object
 */
export const fetchFullConversation = async (conversationId) => {
  return await prisma.groupConversation.findUnique({
    where: { id: conversationId },
    include: {
      group: {
        include: {
          members: {
            include: {
              character: true,
            },
            orderBy: { createdAt: "asc" },
          },
        },
      },
      model: true,
      characterConversations: {
        include: {
          character: true,
        },
      },
    },
  });
};

/**
 * Reset group conversation to initial state
 * @param {string} conversationId - Conversation ID
 * @param {Object} group - Group object
 * @param {string} personaName - User persona name
 * @param {string} personaDescription - User persona description
 */
export const resetConversation = async (
  conversationId,
  group,
  personaName,
  personaDescription
) => {
  console.log("🔄 ====== STARTING RESET ======");
  console.log("🔄 Resetting conversation with persona:", personaName);
  console.log("🔄 Persona description:", personaDescription);
  
  // Delete all messages
  await prisma.groupMessage.deleteMany({
    where: { groupConversationId: conversationId },
  });

  const characters = group.members.map((m) => m.character);
  console.log("🔄 Characters to reset:", characters.map(c => c.name).join(", "));

  // Reset each character's history with NEW system prompt
  for (let i = 0; i < characters.length; i++) {
    console.log(`\n🔄 --- Processing ${characters[i].name} (${i + 1}/${characters.length}) ---`);
    
    // Build fresh history with updated persona information
    const history = buildInitialHistory(
      characters[i],
      characters,
      group,
      personaName,
      personaDescription,
      i
    );

    console.log(`📋 History length for ${characters[i].name}: ${history.length} messages`);
    
    // Check if system prompt has the new persona
    const systemPrompt = history[0];
    if (systemPrompt && systemPrompt.role === "system") {
      const hasPersonaName = systemPrompt.content.includes(personaName);
      console.log(`✅ System prompt includes persona "${personaName}": ${hasPersonaName}`);
      
      if (!hasPersonaName) {
        console.error(`❌ ERROR: System prompt does NOT include persona "${personaName}"!`);
        console.log("System prompt preview:", systemPrompt.content.substring(0, 200));
      }
    }

    // Update the character conversation with new history
    const updateResult = await prisma.characterConversation.updateMany({
      where: {
        groupConversationId: conversationId,
        characterId: characters[i].id,
      },
      data: {
        conversationHistory: history,
      },
    });

    console.log(`💾 Database update result for ${characters[i].name}:`, updateResult);
  }

  // Re-add welcome messages
  await createWelcomeMessages(conversationId, group.members);

  console.log("✅ ====== RESET COMPLETE ======\n");
};

/**
 * Sync all character histories with new replies
 * @param {string} conversationId - Conversation ID
 * @param {Array} characters - Array of character objects
 * @param {Array} characterReplies - Array of replies to sync
 */
export const syncAllCharacterHistories = async (
  conversationId,
  characters,
  characterReplies
) => {
  const syncPromises = characters.map((character) =>
    syncCharacterHistory(
      conversationId,
      character.id,
      characterReplies,
      character.name
    )
  );

  await Promise.all(syncPromises);
};

/**
 * Update conversation timestamp
 * @param {string} conversationId - Conversation ID
 */
export const updateConversationTimestamp = async (conversationId) => {
  await prisma.groupConversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
};