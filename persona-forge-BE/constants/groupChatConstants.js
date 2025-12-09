// Group Chat Configuration Constants

export const GROUP_LIMITS = {
    MAX_CHARACTERS_PER_GROUP: 2,
    MIN_CHARACTERS_PER_GROUP: 1,
  };
  
  export const MESSAGE_TYPES = {
    USER: 'USER',
    CHARACTER: 'CHARACTER',
    SYSTEM: 'SYSTEM',
  };
  
  export const REMINDER_INTERVALS = {
    SINGLE_CHARACTER: 10,
    TWO_CHARACTERS: 14,
  };
  
  export const WORD_LIMITS = {
    MIN: 100,
    MAX: 110,
  };
  
  export const ERROR_MESSAGES = {
    AUTH_REQUIRED: 'Authentication required',
    GROUP_NOT_FOUND: 'Group not found',
    ACCESS_DENIED: 'Access denied to this group',
    TOO_MANY_CHARACTERS: 'This group has too many characters. Maximum 2 characters allowed per group.',
    NO_CHARACTERS: 'This group has no characters. At least 1 character is required.',
    CONVERSATION_NOT_FOUND: 'Conversation not found',
    MESSAGE_REQUIRED: 'Message content is required',
    INVALID_CONVERSATION: 'Conversation not found',
  };
  
  export const SUCCESS_MESSAGES = {
    CONVERSATION_CREATED: 'Conversation created successfully',
    MESSAGE_SENT: 'Message sent successfully',
    CONVERSATION_RESET: 'Group conversation reset successfully',
    BACKGROUND_UPDATED: 'Background updated successfully',
    MODEL_UPDATED: 'Model updated successfully',
    MESSAGES_DELETED: 'Messages deleted successfully',
  };