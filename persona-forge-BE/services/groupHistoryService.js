import prisma from "../config/database.js";
import { formatMessageWithName } from "../utils/groupMessageUtils.js";
import { buildCharacterSystemPrompt, buildReminderPrompt, shouldInjectReminder } from "../prompts/groupChatPrompts.js";

/**
 * Service for managing character conversation histories
 */

/**
 * Initialize conversation history for a character
 * @param {Object} character - Character object
 * @param {Array} allCharacters - All characters in group
 * @param {Object} group - Group object
 * @param {string} personaName - User persona name
 * @param {string} personaDescription - User persona description
 * @param {number} characterIndex - Index of current character
 * @returns {Array} Initial history array
 */
export const buildInitialHistory = (
  character,
  allCharacters,
  group,
  personaName,
  personaDescription,
  characterIndex
) => {
  console.log(`\n🏗️ Building initial history for ${character.name}`);
  console.log(`   Persona Name: "${personaName}"`);
  console.log(`   Persona Description: "${personaDescription}"`);
  console.log(`   Character Index: ${characterIndex}`);
  
  const systemPrompt = buildCharacterSystemPrompt(
    character,
    group,
    personaName,
    personaDescription
  );

  // Verify the system prompt contains the persona
  const hasPersona = systemPrompt.includes(personaName);
  console.log(`   ✅ System prompt includes persona: ${hasPersona}`);
  
  if (!hasPersona) {
    console.error(`   ❌ WARNING: System prompt does NOT include "${personaName}"!`);
  }

  const history = [{ role: "system", content: systemPrompt }];

  // Add welcome messages from all characters
  for (let j = 0; j < allCharacters.length; j++) {
    const otherCharacter = allCharacters[j];
    const formattedWelcome = formatMessageWithName(
      otherCharacter.name,
      otherCharacter.welcomeText
    );

    if (characterIndex === j) {
      // Own welcome message
      history.push({
        role: "assistant",
        content: formattedWelcome,
        name: otherCharacter.name,
      });
    } else {
      // Other characters' welcome messages
      history.push({
        role: "user",
        content: formattedWelcome,
        name: otherCharacter.name,
      });
    }
  }

  console.log(`   📦 Total history items: ${history.length}`);
  return history;
};

/**
 * Create initial character conversations for a group
 * @param {string} conversationId - Group conversation ID
 * @param {Array} characters - Array of character objects
 * @param {Object} group - Group object
 * @param {string} personaName - User persona name
 * @param {string} personaDescription - User persona description
 */
export const initializeCharacterConversations = async (
  conversationId,
  characters,
  group,
  personaName,
  personaDescription
) => {
  const createPromises = characters.map((character, index) => {
    const history = buildInitialHistory(
      character,
      characters,
      group,
      personaName,
      personaDescription,
      index
    );

    return prisma.characterConversation.create({
      data: {
        groupConversationId: conversationId,
        characterId: character.id,
        conversationHistory: history,
      },
    });
  });

  await Promise.all(createPromises);
};

/**
 * Add user message to character's history
 * @param {Array} history - Current history
 * @param {string} message - User message
 * @param {string} personaName - User persona name
 * @returns {Array} Updated history
 */
export const addUserMessageToHistory = (history, message, personaName) => {
  return [
    ...history,
    {
      role: "user",
      content: message,
      name: personaName,
    },
  ];
};

/**
 * Add character reply to history
 * @param {Array} history - Current history
 * @param {string} content - Reply content
 * @param {string} characterName - Character name
 * @returns {Array} Updated history
 */
export const addCharacterReplyToHistory = (history, content, characterName) => {
  return [
    ...history,
    {
      role: "assistant",
      content: content,
      name: characterName,
    },
  ];
};

/**
 * Add other characters' replies to history (as user messages)
 * @param {Array} history - Current history
 * @param {Array} replies - Array of character replies
 * @returns {Array} Updated history
 */
export const addOtherReplies = (history, replies) => {
  const newHistory = [...history];
  
  for (const reply of replies) {
    newHistory.push({
      role: "user",
      content: reply.content,
      name: reply.characterName,
    });
  }
  
  return newHistory;
};

/**
 * Inject reminder prompt if needed
 * Reminder is injected every 5 user messages for each character
 * @param {Array} history - Current history
 * @param {number} userMessageCount - Number of user messages sent
 * @param {Object} currentCharacter - Current character object
 * @param {Array} allCharacters - All characters
 * @param {string} personaName - User persona name
 * @returns {Array} History with reminder if applicable
 */
export const injectReminderIfNeeded = (
  history,
  userMessageCount,
  currentCharacter,
  allCharacters,
  personaName
) => {
  // Check if we should inject reminder (every 5 user messages)
  if (shouldInjectReminder(userMessageCount)) {
    const reminderPrompt = buildReminderPrompt(
      currentCharacter,
      allCharacters,
      personaName
    );

    // Insert reminder before the last message
    const newHistory = [...history];
    newHistory.splice(newHistory.length - 1, 0, {
      role: "system",
      content: reminderPrompt,
    });

    console.log(
      `📌 ✅ REMINDER INJECTED for ${currentCharacter.name} at user message #${userMessageCount}`
    );

    return newHistory;
  }

  return history;
};

/**
 * Sync other characters' replies into a character's history
 * @param {string} conversationId - Group conversation ID
 * @param {string} characterId - Character ID to sync
 * @param {Array} replies - Array of replies to sync
 * @param {string} currentCharacterName - Current character name
 */
export const syncCharacterHistory = async (
  conversationId,
  characterId,
  replies,
  currentCharacterName
) => {
  const charConv = await prisma.characterConversation.findFirst({
    where: {
      groupConversationId: conversationId,
      characterId: characterId,
    },
  });

  if (!charConv) return;

  let history = Array.isArray(charConv.conversationHistory)
    ? [...charConv.conversationHistory]
    : [];

  for (const reply of replies) {
    if (reply.characterName !== currentCharacterName) {
      const alreadyExists = history.some(
        (msg) =>
          msg.content === reply.content && msg.name === reply.characterName
      );

      if (!alreadyExists) {
        history.push({
          role: "user",
          content: reply.content,
          name: reply.characterName,
        });
      }
    }
  }

  await prisma.characterConversation.updateMany({
    where: {
      groupConversationId: conversationId,
      characterId: characterId,
    },
    data: {
      conversationHistory: history,
    },
  });
};