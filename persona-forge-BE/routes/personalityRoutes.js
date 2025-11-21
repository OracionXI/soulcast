import express from 'express';
import { 
  getAllPersonalities, 
  createPersonality, 
  updatePersonality, 
  deletePersonality 
} from '../controllers/personalityController.js';

const router = express.Router();

// Get all personalities (filtered by userId)
router.get('/', getAllPersonalities);

// Create new personality
router.post('/', createPersonality);

// Update personality
router.put('/:id', updatePersonality);

// Delete personality
router.delete('/:id', deletePersonality);

export default router;