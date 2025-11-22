import express from 'express';
import {
  getAllGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
} from '../controllers/groupController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get all groups for authenticated user
router.get('/', getAllGroups);

// Get single group by ID
router.get('/:id', getGroupById);

// Create new group
router.post('/', createGroup);

// Update group
router.put('/:id', updateGroup);

// Delete group
router.delete('/:id', deleteGroup);

export default router;