import { GROUP_LIMITS, ERROR_MESSAGES } from '../constants/groupChatConstants.js';

/**
 * Validation utilities for group chat operations
 */

/**
 * Validate group membership count
 * @param {Object} group - Group object with members
 * @throws {Error} If validation fails
 */
export const validateGroupMemberCount = (group) => {
  if (group.members.length > GROUP_LIMITS.MAX_CHARACTERS_PER_GROUP) {
    throw new Error(ERROR_MESSAGES.TOO_MANY_CHARACTERS);
  }

  if (group.members.length < GROUP_LIMITS.MIN_CHARACTERS_PER_GROUP) {
    throw new Error(ERROR_MESSAGES.NO_CHARACTERS);
  }
};

/**
 * Validate user owns the group
 * @param {Object} group - Group object
 * @param {string} userId - User ID
 * @throws {Error} If validation fails
 */
export const validateGroupOwnership = (group, userId) => {
  if (group.creatorId !== userId) {
    throw new Error(ERROR_MESSAGES.ACCESS_DENIED);
  }
};

/**
 * Validate conversation ownership
 * @param {Object} conversation - Conversation object
 * @param {string} userId - User ID
 * @throws {Error} If validation fails
 */
export const validateConversationOwnership = (conversation, userId) => {
  if (conversation.userId !== userId) {
    throw new Error(ERROR_MESSAGES.ACCESS_DENIED);
  }
};

/**
 * Validate message content
 * @param {string} content - Message content
 * @throws {Error} If validation fails
 */
export const validateMessageContent = (content) => {
  if (!content || !content.trim()) {
    throw new Error(ERROR_MESSAGES.MESSAGE_REQUIRED);
  }
};

/**
 * Validate authentication
 * @param {string} userId - User ID
 * @throws {Error} If validation fails
 */
export const validateAuthentication = (userId) => {
  if (!userId) {
    throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
  }
};