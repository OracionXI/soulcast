import prisma from "../config/database.js";
import { sendChatRequest } from "./chatService.js";
import {
  formatMessageWithName,
  cleanCharacterResponse,
  extractAIContent,
} from "../utils/groupMessageUtils.js";
import {
  addUserMessageToHistory,
  addCharacterReplyToHistory,
  addOtherReplies,
  injectReminderIfNeeded,
} from "./groupHistoryService.js";

/**
 * Service for handling group message operations
 */

/**
 * Save user message to database
 * @param {string} conversationId - Group conversation ID
 * @param {string} content - Message content
 * @returns {Promise<Object>} Created message
 */
export const saveUserMessage = async (conversationId, content) => {
  return await prisma.groupMessage.create({
    data: {
      groupConversationId: conversationId,
      content: content,
      senderType: "USER",
    },
  });
};

/**
 * Save character message to database
 * @param {string} conversationId - Group conversation ID
 * @param {string} content - Message content
 * @param {string} characterId - Character ID
 * @returns {Promise<Object>} Created message with character data
 */
export const saveCharacterMessage = async (
  conversationId,
  content,
  characterId
) => {
  return await prisma.groupMessage.create({
    data: {
      groupConversationId: conversationId,
      content: content,
      senderType: "CHARACTER",
      characterId: characterId,
    },
    include: {
      character: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
        },
      },
    },
  });
};

/**
 * Save system/error message
 * @param {string} conversationId - Group conversation ID
 * @param {string} content - Message content
 * @param {string} characterId - Character ID
 * @returns {Promise<Object>} Created message
 */
export const saveSystemMessage = async (
  conversationId,
  content,
  characterId
) => {
  return await prisma.groupMessage.create({
    data: {
      groupConversationId: conversationId,
      content: content,
      senderType: "SYSTEM",
      characterId: characterId,
    },
    include: {
      character: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
        },
      },
    },
  });
};

/**
 * Get user message count from database
 * @param {string} conversationId - Group conversation ID
 * @returns {Promise<number>} User message count
 */
export const getUserMessageCount = async (conversationId) => {
  const userMessages = await prisma.groupMessage.count({
    where: { 
      groupConversationId: conversationId,
      senderType: "USER"
    },
  });
  return userMessages;
};

/**
 * Process character response through AI
 * @param {Object} params - Processing parameters
 * @returns {Promise<Object>} Character reply object
 */
export const processCharacterResponse = async ({
  character,
  conversation,
  userMessage,
  characterReplies,
  personaName,
  allCharacters,
  modelName,
  userMessageCount,
  characterIndex,
}) => {
  console.log(
    `🎭 Processing response for character ${characterIndex + 1}/${
      allCharacters.length
    }: ${character.name}`
  );

  // Get character's conversation history
  const charConv = conversation.characterConversations.find(
    (cc) => cc.characterId === character.id
  );

  if (!charConv) {
    console.warn("⚠️ No conversation history found for:", character.name);
    return null;
  }

  let history = Array.isArray(charConv.conversationHistory)
    ? [...charConv.conversationHistory]
    : [];

  // Add user message
  history = addUserMessageToHistory(history, userMessage, personaName);

  // Add previous character responses from this turn
  history = addOtherReplies(history, characterReplies);

  // Check and inject reminder if needed (based on user message count)
  history = injectReminderIfNeeded(
    history,
    userMessageCount,
    character,
    allCharacters,
    personaName
  );

  console.log(`📤 Sending request to AI for ${character.name}...`);
  console.log(`📊 History length: ${history.length} messages`);
  console.log(`📊 User message count: ${userMessageCount}`);

  try {
    // Get AI response
    const aiResponse = await sendChatRequest(history, modelName);
    let aiContent = extractAIContent(aiResponse);

    console.log(
      `📝 Raw AI response for ${character.name}:`,
      aiContent?.substring(0, 100)
    );

    // Clean response
    aiContent = cleanCharacterResponse(
      aiContent,
      character.name,
      allCharacters,
      personaName
    );

    console.log(
      `🧹 Cleaned AI response for ${character.name}:`,
      aiContent?.substring(0, 100)
    );

    // Format with name prefix
    aiContent = formatMessageWithName(character.name, aiContent);

    console.log(
      `✅ Final formatted response for ${character.name}:`,
      aiContent?.substring(0, 100)
    );

    // Save message to database
    const characterMessage = await saveCharacterMessage(
      conversation.id,
      aiContent,
      character.id
    );

    // Update character's history with their response
    history = addCharacterReplyToHistory(history, aiContent, character.name);

    // Save updated history
    await prisma.characterConversation.updateMany({
      where: {
        groupConversationId: conversation.id,
        characterId: character.id,
      },
      data: {
        conversationHistory: history,
      },
    });

    console.log(`✅ Updated history for ${character.name}`);

    return {
      characterName: character.name,
      content: aiContent,
      message: characterMessage,
    };
  } catch (error) {
    console.error(`❌ AI Error for character ${character.name}:`, error);

    const errorContent = formatMessageWithName(
      character.name,
      `*couldn't respond at the moment.*`
    );

    const errorMessage = await saveSystemMessage(
      conversation.id,
      errorContent,
      character.id
    );

    return {
      characterName: character.name,
      content: errorContent,
      message: errorMessage,
    };
  }
};

/**
 * Process all character responses sequentially
 * @param {Object} params - Processing parameters
 * @returns {Promise<Array>} Array of character replies
 */
export const processAllCharacterResponses = async ({
  characters,
  conversation,
  userMessage,
  personaName,
  modelName,
  userMessageCount,
}) => {
  const characterReplies = [];

  for (let i = 0; i < characters.length; i++) {
    const reply = await processCharacterResponse({
      character: characters[i],
      conversation,
      userMessage,
      characterReplies,
      personaName,
      allCharacters: characters,
      modelName,
      userMessageCount,
      characterIndex: i,
    });

    if (reply) {
      characterReplies.push(reply);
    }
  }

  return characterReplies;
};