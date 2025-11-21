import express from 'express';
import {
  getOrCreateConversation,
  saveMessage,
  getConversationMessages,
  deleteMessage,
  resetConversation,
  updateConversationBackground,
  updateConversationModel,
} from '../controllers/conversationController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// All conversation routes use optionalAuth (works with or without login)
router.post('/', optionalAuth, getOrCreateConversation);
router.post('/message', optionalAuth, saveMessage);
router.get('/:conversationId/messages', optionalAuth, getConversationMessages);
router.delete('/message/:id', optionalAuth, deleteMessage);
router.post('/:conversationId/reset', optionalAuth, resetConversation);
router.put('/:conversationId/background', optionalAuth, updateConversationBackground);
router.put('/:conversationId/model', updateConversationModel);

export default router;

