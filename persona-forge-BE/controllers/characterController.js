import prisma from '../config/database.js';

// Store active chat sessions: { characterId: Set(userIds) }
const activeSessions = new Map();

// Helper to track user in character chat
export const trackChatSession = (characterId, userId) => {
  if (!activeSessions.has(characterId)) {
    activeSessions.set(characterId, new Set());
  }
  activeSessions.get(characterId).add(userId);
};

// Helper to remove user from character chat
export const removeChatSession = (characterId, userId) => {
  if (activeSessions.has(characterId)) {
    activeSessions.get(characterId).delete(userId);
  }
};

// Helper to get active users for a character
export const getActiveSessions = (characterId) => {
  return activeSessions.has(characterId) 
    ? Array.from(activeSessions.get(characterId)) 
    : [];
};

export const updateCharacter = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, title, description, personality, scenario, welcomeText, imageUrl, isPublic } = req.body;
    
    // Check if user owns this character
    if (req.user) {
      const existingCharacter = await prisma.character.findUnique({
        where: { id },
        select: { creatorId: true, isPublic: true }
      });
      
      if (existingCharacter && existingCharacter.creatorId !== req.user.userId) {
        return res.status(403).json({ error: 'You do not have permission to edit this character' });
      }

      // 🔒 If character is being made private, kick all non-owner users
      if (existingCharacter && existingCharacter.isPublic && isPublic === false) {
        const activeUsers = getActiveSessions(id);
        const usersToKick = activeUsers.filter(userId => userId !== req.user.userId);
        
        console.log(`🚫 Character ${id} made private. Kicking users:`, usersToKick);
        
        // Clear all sessions except owner
        if (activeSessions.has(id)) {
          activeSessions.set(id, new Set([req.user.userId]));
        }
      }
    }
    
    const character = await prisma.character.update({
      where: { id },
      data: {
        name,
        title,
        description,
        personality,
        scenario,
        welcomeText,
        imageUrl,
        ...(isPublic !== undefined && { isPublic }),
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          }
        }
      }
    });
    
    res.json(character);
  } catch (error) {
    console.error('Update Character Error:', error);
    res.status(500).json({ error: 'Failed to update character' });
  }
};

// New endpoint: Check if user still has access
export const checkCharacterAccess = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    
    const character = await prisma.character.findUnique({
      where: { id },
      select: { isPublic: true, creatorId: true }
    });
    
    if (!character) {
      return res.status(404).json({ hasAccess: false, reason: 'Character not found' });
    }
    
    const hasAccess = character.isPublic || character.creatorId === userId;
    
    res.json({ 
      hasAccess,
      reason: hasAccess ? null : 'Character is private'
    });
  } catch (error) {
    console.error('Check Access Error:', error);
    res.status(500).json({ hasAccess: false, reason: 'Error checking access' });
  }
};

// Keep all other existing functions...
export const getAllCharacters = async (req, res) => {
  try {
    const userId = req.user?.userId;
    
    const whereClause = userId 
      ? {
          OR: [
            { isPublic: true },
            { creatorId: userId }
          ]
        }
      : { isPublic: true };

    const characters = await prisma.character.findMany({
      where: whereClause,
      orderBy: { lastMessageDate: 'desc' },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          }
        }
      }
    });
    
    res.json(characters);
  } catch (error) {
    console.error('Get Characters Error:', error);
    res.status(500).json({ error: 'Failed to fetch characters' });
  }
};

export const getCharacterById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    
    const character = await prisma.character.findUnique({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          }
        }
      }
    });
    
    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }
    
    if (!character.isPublic && character.creatorId !== userId) {
      return res.status(403).json({ error: 'You do not have access to this character' });
    }
    
    res.json(character);
  } catch (error) {
    console.error('Get Character Error:', error);
    res.status(500).json({ error: 'Failed to fetch character' });
  }
};

export const createCharacter = async (req, res) => {
  try {
    const { name, title, description, personality, scenario, welcomeText, imageUrl, isPublic } = req.body;
    
    let creatorId = req.user?.userId;
    
    if (!creatorId) {
      const defaultUser = await prisma.user.upsert({
        where: { email: 'default@personaforge.com' },
        update: {},
        create: {
          email: 'default@personaforge.com',
          name: 'Default User',
          password: 'placeholder',
        },
      });
      creatorId = defaultUser.id;
    }
    
    const character = await prisma.character.create({
      data: {
        name,
        title,
        description,
        personality,
        scenario,
        welcomeText,
        imageUrl,
        isPublic: isPublic !== undefined ? isPublic : true,
        lastMessageDate: new Date(),
        creatorId,
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          }
        }
      }
    });
    
    res.status(201).json(character);
  } catch (error) {
    console.error('Create Character Error:', error);
    res.status(500).json({ error: 'Failed to create character' });
  }
};

export const deleteCharacter = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (req.user) {
      const existingCharacter = await prisma.character.findUnique({
        where: { id },
        select: { creatorId: true }
      });
      
      if (existingCharacter && existingCharacter.creatorId !== req.user.userId) {
        return res.status(403).json({ error: 'You do not have permission to delete this character' });
      }
    }
    
    await prisma.character.delete({
      where: { id },
    });
    res.json({ message: 'Character deleted successfully' });
  } catch (error) {
    console.error('Delete Character Error:', error);
    res.status(500).json({ error: 'Failed to delete character' });
  }
};