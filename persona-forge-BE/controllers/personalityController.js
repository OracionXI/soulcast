import prisma from '../config/database.js';

export const getAllPersonalities = async (req, res) => {
  try {
    const { userId } = req.query;
    
    // Only return personalities for the specific user (private)
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const personalities = await prisma.personality.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    
    res.json(personalities);
  } catch (error) {
    console.error('Get Personalities Error:', error);
    res.status(500).json({ error: 'Failed to fetch personalities' });
  }
};

export const createPersonality = async (req, res) => {
  try {
    const { name, description, userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    if (!name || !description) {
      return res.status(400).json({ error: 'Name and description are required' });
    }
    
    const personality = await prisma.personality.create({
      data: {
        name,
        description,
        userId,
      },
    });
    
    res.status(201).json(personality);
  } catch (error) {
    console.error('Create Personality Error:', error);
    res.status(500).json({ error: 'Failed to create personality' });
  }
};

export const updatePersonality = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, userId } = req.body;
    
    // Verify ownership
    const existing = await prisma.personality.findUnique({
      where: { id },
    });
    
    if (!existing) {
      return res.status(404).json({ error: 'Personality not found' });
    }
    
    if (userId && existing.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to update this personality' });
    }
    
    const personality = await prisma.personality.update({
      where: { id },
      data: {
        name,
        description,
      },
    });
    
    res.json(personality);
  } catch (error) {
    console.error('Update Personality Error:', error);
    res.status(500).json({ error: 'Failed to update personality' });
  }
};

export const deletePersonality = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
    
    // Verify ownership
    const existing = await prisma.personality.findUnique({
      where: { id },
    });
    
    if (!existing) {
      return res.status(404).json({ error: 'Personality not found' });
    }
    
    if (userId && existing.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to delete this personality' });
    }
    
    await prisma.personality.delete({
      where: { id },
    });
    
    res.json({ message: 'Personality deleted successfully' });
  } catch (error) {
    console.error('Delete Personality Error:', error);
    res.status(500).json({ error: 'Failed to delete personality' });
  }
};