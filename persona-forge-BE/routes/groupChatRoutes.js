import express from 'express';
import { 
  getOrCreateGroupConversation,
  getGroupMessages,
  sendGroupMessage,
  resetGroupConversation,
  updateGroupBackground,
  updateGroupModel,
  deleteGroupMessage
} from '../controllers/groupChatController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get or create group conversation
router.post('/conversations', getOrCreateGroupConversation);

// Get messages for a group conversation
router.get('/conversations/:conversationId/messages', getGroupMessages);

// Send message in group chat (triggers all character responses)
router.post('/conversations/message', sendGroupMessage);

// Reset group conversation
router.post('/conversations/:conversationId/reset', resetGroupConversation);

// Update background
router.put('/conversations/:conversationId/background', updateGroupBackground);

// Update model
router.put('/conversations/:conversationId/model', updateGroupModel);

// Delete message (and all after it)
router.delete('/conversations/message/:messageId', deleteGroupMessage);

export default router;