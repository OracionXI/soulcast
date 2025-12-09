import prisma from '../config/database.js';

// Helper function to check character access
const checkCharacterAccess = async (characterId, userId) => {
  const character = await prisma.character.findUnique({
    where: { id: characterId }
  });

  if (!character) {
    return { hasAccess: false, error: 'Character not found', character: null };
  }

  const hasAccess = character.isPublic || character.creatorId === userId;
  
  if (!hasAccess) {
    return { hasAccess: false, error: 'This character is private. You do not have access.', character };
  }

  return { hasAccess: true, character };
};

export const getOrCreateConversation = async (req, res) => {
  try {
    console.log('🔥 Request body:', req.body);
    console.log('👤 Authenticated user:', req.user);
    
    const { characterId, personalityId } = req.body;
    
    if (!characterId) {
      return res.status(400).json({ error: 'characterId is required' });
    }

    console.log('🔍 Looking for character:', characterId);

    // Get user ID
    let userId;
    
    if (req.user) {
      userId = req.user.userId;
      console.log('✅ Using authenticated user:', userId);
    } else {
      console.log('👤 No authenticated user, ensuring default user exists...');
      const defaultUser = await prisma.user.upsert({
        where: { email: 'default@personaforge.com' },
        update: {},
        create: {
          email: 'default@personaforge.com',
          name: 'Default User',
          password: 'placeholder',
        }
      });
      userId = defaultUser.id;
      console.log('✅ Using default user:', userId);
    }

    // 🔒 CHECK ACCESS
    const { hasAccess, error, character } = await checkCharacterAccess(characterId, userId);
    
    if (!hasAccess) {
      console.error('❌ Access denied:', error);
      return res.status(403).json({ error });
    }

    console.log('✅ Character found and accessible:', character.name);

    // Verify user exists
    const userExists = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!userExists) {
      console.error('❌ User not found:', userId);
      return res.status(404).json({ error: 'User not found' });
    }

    // Try to find existing conversation
    console.log('🔍 Looking for existing conversation...');
    let conversation = await prisma.conversation.findFirst({
      where: {
        characterId,
        userId,
      },
      include: {
        messages: {
          orderBy: { timestamp: 'asc' },
        },
        character: true,
        model: true, // 🆕 Include model
      },
    });

    if (conversation) {
      console.log('✅ Found existing conversation:', conversation.id);
      return res.json(conversation);
    }

    // 🆕 Get default model (first active model)
    const defaultModel = await prisma.model.findFirst({
      where: { isActive: true },
      orderBy: { order: 'asc' }
    });

    // Create new conversation with default model
    console.log('➕ Creating new conversation...');
    conversation = await prisma.conversation.create({
      data: {
        characterId,
        userId,
        personalityId: personalityId || null,
        modelId: defaultModel?.id || null, // 🆕 Set default model
      },
      include: {
        character: true,
        messages: true,
        model: true, // 🆕 Include model
      },
    });

    console.log('✅ Conversation created:', conversation.id);

    // Add welcome message
    console.log('💬 Adding welcome message...');
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: character.welcomeText,
        sender: 'CHARACTER',
      },
    });

    // Fetch updated conversation with messages
    const updatedConversation = await prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: {
        messages: {
          orderBy: { timestamp: 'asc' },
        },
        character: true,
        model: true, // 🆕 Include model
      },
    });

    console.log('🎉 Returning conversation with', updatedConversation.messages.length, 'messages');
    res.json(updatedConversation);

  } catch (error) {
    console.error('❌ Get/Create Conversation Error:', error);
    console.error('Error details:', error.message);
    res.status(500).json({ 
      error: 'Failed to manage conversation',
      details: error.message,
      code: error.code || 'UNKNOWN'
    });
  }
};

// 🆕 NEW: Update conversation model
export const updateConversationModel = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { modelId } = req.body;
    const userId = req.user?.userId;
    
    // Get conversation with character info
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { character: true }
    });
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    // 🔒 CHECK ACCESS
    const { hasAccess, error } = await checkCharacterAccess(
      conversation.characterId,
      userId || conversation.userId
    );
    
    if (!hasAccess) {
      return res.status(403).json({ error });
    }
    
    // Verify model exists
    const model = await prisma.model.findUnique({
      where: { id: modelId }
    });
    
    if (!model) {
      return res.status(404).json({ error: 'Model not found' });
    }
    
    // Update conversation model
    const updatedConversation = await prisma.conversation.update({
      where: { id: conversationId },
      data: { modelId },
      include: { model: true }
    });
    
    res.json(updatedConversation);
  } catch (error) {
    console.error('Update Model Error:', error);
    res.status(500).json({ error: 'Failed to update model', details: error.message });
  }
};

export const saveMessage = async (req, res) => {
  try {
    const { conversationId, content, sender } = req.body;
    const userId = req.user?.userId;
    
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { character: true }
    });
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    const { hasAccess, error } = await checkCharacterAccess(
      conversation.characterId, 
      userId || conversation.userId
    );
    
    if (!hasAccess) {
      return res.status(403).json({ error });
    }
    
    const message = await prisma.message.create({
      data: {
        conversationId,
        content,
        sender: sender.toUpperCase(),
      },
    });
    
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
    
    await prisma.character.update({
      where: { id: conversation.characterId },
      data: { lastMessageDate: new Date() },
    });
    
    res.status(201).json(message);
  } catch (error) {
    console.error('Save Message Error:', error);
    res.status(500).json({ error: 'Failed to save message', details: error.message });
  }
};

export const getConversationMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.userId;
    
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { character: true }
    });
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    const { hasAccess, error } = await checkCharacterAccess(
      conversation.characterId,
      userId || conversation.userId
    );
    
    if (!hasAccess) {
      return res.status(403).json({ error });
    }
    
    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { timestamp: 'asc' },
    });
    
    res.json(messages);
  } catch (error) {
    console.error('Get Messages Error:', error);
    res.status(500).json({ error: 'Failed to fetch messages', details: error.message });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    
    const message = await prisma.message.findUnique({
      where: { id },
      include: {
        conversation: {
          include: { character: true }
        }
      }
    });
    
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    const { hasAccess, error } = await checkCharacterAccess(
      message.conversation.characterId,
      userId || message.conversation.userId
    );
    
    if (!hasAccess) {
      return res.status(403).json({ error });
    }
    
    await prisma.message.delete({
      where: { id },
    });
    
    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete Message Error:', error);
    res.status(500).json({ error: 'Failed to delete message', details: error.message });
  }
};

export const resetConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.userId;
    
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { character: true }
    });
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    const { hasAccess, error } = await checkCharacterAccess(
      conversation.characterId,
      userId || conversation.userId
    );
    
    if (!hasAccess) {
      return res.status(403).json({ error });
    }

    await prisma.message.deleteMany({
      where: { conversationId },
    });

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: conversation.character.welcomeText,
        sender: 'CHARACTER',
      },
    });
    
    console.log('✅ Conversation reset with updated welcome message');
    res.json({ message: 'Conversation reset successfully' });
  } catch (error) {
    console.error('Reset Conversation Error:', error);
    res.status(500).json({ error: 'Failed to reset conversation', details: error.message });
  }
};

export const updateConversationBackground = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { backgroundUrl } = req.body;
    const userId = req.user?.userId;
    
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { character: true }
    });
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    const { hasAccess, error } = await checkCharacterAccess(
      conversation.characterId,
      userId || conversation.userId
    );
    
    if (!hasAccess) {
      return res.status(403).json({ error });
    }
    
    const updatedConversation = await prisma.conversation.update({
      where: { id: conversationId },
      data: { backgroundUrl },
    });
    
    res.json(updatedConversation);
  } catch (error) {
    console.error('Update Background Error:', error);
    res.status(500).json({ error: 'Failed to update background', details: error.message });
  }
};