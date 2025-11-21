import express from 'express';
import {
  getAllCharacters,
  getCharacterById,
  createCharacter,
  updateCharacter,
  deleteCharacter,
} from '../controllers/characterController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes use optionalAuth to check if user is logged in
router.get('/', optionalAuth, getAllCharacters);
router.get('/:id', optionalAuth, getCharacterById);
router.post('/', optionalAuth, createCharacter);
router.put('/:id', optionalAuth, updateCharacter);
router.delete('/:id', optionalAuth, deleteCharacter);

export default router;