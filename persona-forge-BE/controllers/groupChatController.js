import prisma from '../config/database.js';
import { sendChatRequest } from '../services/chatService.js';
import { 
  buildCharacterSystemPrompt, 
  buildReminderPrompt,
  calculateReminderInterval 
} from '../prompts/groupChatPrompts.js';

// Helper function to format message with name prefix
const formatMessageWithName = (name, content) => {
  if (!content) return `${name}: `;
  
  // Trim the content first
  const trimmedContent = content.trim();
  
  // Check if content already starts with "name:" (case-insensitive, flexible spacing)
  const namePrefixPattern = new RegExp(`^${name}\\s*:\\s*`, 'i');
  
  if (namePrefixPattern.test(trimmedContent)) {
    // Already has the prefix, just return cleaned version
    return trimmedContent.replace(namePrefixPattern, `${name}: `);
  }
  
  // Add the prefix
  return `${name}: ${trimmedContent}`;
};

// Helper function to ensure response ends with complete sentence
const ensureCompleteSentence = (content) => {
  if (!content) return content;
  
  const trimmed = content.trim();
  
  // Check if ends with proper punctuation
  const endsWithPunctuation = /[.!?][\s]*$/.test(trimmed);
  
  if (!endsWithPunctuation) {
    // Find the last complete sentence
    const lastSentenceMatch = trimmed.match(/^(.*[.!?])/);
    
    if (lastSentenceMatch) {
      // Return content up to last complete sentence
      return lastSentenceMatch[1].trim();
    }
    
    // If no complete sentence found, add period
    return trimmed + '.';
  }
  
  return trimmed;
};

// Helper function to clean character response and remove other characters' dialogue
const cleanCharacterResponse = (content, currentCharacterName, allCharacters, personaName) => {
  if (!content) return '';
  
  // Remove the character's name prefix temporarily for processing
  let cleanContent = content.replace(new RegExp(`^${currentCharacterName}\\s*:\\s*`, 'i'), '').trim();
  
  // Get all names to look for (other characters + user persona)
  const otherNames = [
    personaName,
    ...allCharacters
      .filter(c => c.name !== currentCharacterName)
      .map(c => c.name)
  ];
  
  // Split content into lines
  const lines = cleanContent.split('\n');
  const validLines = [];
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) {
      validLines.push(line);
      continue;
    }
    
    // Check if line starts with another character's name followed by colon or quoted dialogue
    let isOtherCharacterDialogue = false;
    
    for (const name of otherNames) {
      // Check for "Name:" pattern (case-insensitive)
      const nameColonPattern = new RegExp(`^${name}\\s*:`, 'i');
      // Check for "Name would/might/says" pattern
      const nameActionPattern = new RegExp(`^${name}\\s+(would|might|says|thinks|probably)`, 'i');
      // Check for quoted dialogue attributed to others: Name: "dialogue" or "dialogue" - Name
      const quotedPattern = new RegExp(`${name}\\s*:\\s*["']|["']\\s*-\\s*${name}`, 'i');
      
      if (nameColonPattern.test(trimmedLine) || 
          nameActionPattern.test(trimmedLine) || 
          quotedPattern.test(trimmedLine)) {
        isOtherCharacterDialogue = true;
        console.log(`⚠️ Filtered out line for ${name}:`, trimmedLine);
        break;
      }
    }
    
    if (!isOtherCharacterDialogue) {
      validLines.push(line);
    } else {
      // Stop processing at first occurrence of other character's dialogue
      break;
    }
  }
  
  const cleanedContent = validLines.join('\n').trim();
  
  // Ensure complete sentences
  return ensureCompleteSentence(cleanedContent);
};

// Get or create group conversation
export const getOrCreateGroupConversation = async (req, res) => {
  try {
    const { groupId } = req.body;
    const userId = req.user?.userId;

    console.log('🔥 Group Conversation Request:', { groupId, userId });

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!groupId) {
      return res.status(400).json({ error: 'Group ID is required' });
    }

    // Verify group exists and user has access
    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
          include: {
            character: true
          },
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    if (group.creatorId !== userId) {
      return res.status(403).json({ error: 'Access denied to this group' });
    }

    console.log('✅ Group found:', group.name, 'with', group.members.length, 'characters');

    // Check if conversation already exists
    let conversation = await prisma.groupConversation.findFirst({
      where: {
        groupId,
        userId
      },
      include: {
        model: true,
        characterConversations: {
          include: {
            character: true
          }
        }
      }
    });

    if (conversation) {
      console.log('✅ Found existing conversation:', conversation.id);
      return res.json(conversation);
    }

    // Get default model
    const defaultModel = await prisma.model.findFirst({
      where: { isActive: true },
      orderBy: { order: 'asc' }
    });

    console.log('➕ Creating new group conversation...');

    // Create new conversation
    conversation = await prisma.groupConversation.create({
      data: {
        userId,
        groupId,
        modelId: defaultModel?.id
      },
      include: {
        model: true,
        characterConversations: true
      }
    });

    console.log('✅ Conversation created:', conversation.id);

    // Get user info for persona
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        personalities: {
          take: 1,
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    const personaName = user?.personalities?.[0]?.name || user?.name || 'User';
    const personaDescription = user?.personalities?.[0]?.description || '';

    // Create character conversations with initial histories
    // Each character sees OTHER characters' welcome messages as "user" messages
    const characters = group.members.map(m => m.character);

    for (let i = 0; i < characters.length; i++) {
      const currentCharacter = characters[i];
      const systemPrompt = buildCharacterSystemPrompt(currentCharacter, group, personaName, personaDescription);
      
      // Build initial history for this character
      const history = [
        {
          role: 'system',
          content: systemPrompt
        }
      ];

      // Add welcome messages from all characters with name prefixes
      for (let j = 0; j < characters.length; j++) {
        const otherCharacter = characters[j];
        const formattedWelcome = formatMessageWithName(otherCharacter.name, otherCharacter.welcomeText);
        
        if (i === j) {
          // This is the current character's own welcome message
          history.push({
            role: 'assistant',
            content: formattedWelcome,
            name: otherCharacter.name
          });
        } else {
          // Other characters' welcome messages appear as user messages
          history.push({
            role: 'user',
            content: formattedWelcome,
            name: otherCharacter.name
          });
        }
      }

      await prisma.characterConversation.create({
        data: {
          groupConversationId: conversation.id,
          characterId: currentCharacter.id,
          conversationHistory: history
        }
      });

      console.log('✅ Created conversation history for:', currentCharacter.name);
    }

    // Send welcome messages from all characters to the group with name prefixes
    for (const member of group.members) {
      const formattedWelcome = formatMessageWithName(member.character.name, member.character.welcomeText);
      
      await prisma.groupMessage.create({
        data: {
          groupConversationId: conversation.id,
          content: formattedWelcome,
          senderType: 'CHARACTER',
          characterId: member.characterId
        }
      });

      console.log('💬 Added welcome message for:', member.character.name);
    }

    // Fetch the complete conversation with all data
    conversation = await prisma.groupConversation.findUnique({
      where: { id: conversation.id },
      include: {
        model: true,
        characterConversations: {
          include: {
            character: true
          }
        }
      }
    });

    console.log('🎉 Returning conversation with', group.members.length, 'characters initialized');
    res.json(conversation);

  } catch (error) {
    console.error('❌ Get/Create Group Conversation Error:', error);
    res.status(500).json({ 
      error: 'Failed to get/create conversation', 
      details: error.message 
    });
  }
};

// Get group conversation messages
export const getGroupMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Verify user owns this conversation
    const conversation = await prisma.groupConversation.findUnique({
      where: { id: conversationId }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.userId !== userId) {
      return res.status(403).json({ error: 'Access denied to this conversation' });
    }

    const messages = await prisma.groupMessage.findMany({
      where: { groupConversationId: conversationId },
      include: {
        character: {
          select: {
            id: true,
            name: true,
            imageUrl: true
          }
        }
      },
      orderBy: { timestamp: 'asc' }
    });

    res.json(messages);
  } catch (error) {
    console.error('❌ Get Group Messages Error:', error);
    res.status(500).json({ error: 'Failed to fetch messages', details: error.message });
  }
};

// Send message in group chat
export const sendGroupMessage = async (req, res) => {
  try {
    const { conversationId, content } = req.body;
    const userId = req.user?.userId;

    console.log('📨 Incoming group message:', { conversationId, contentLength: content?.length });

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    // Verify conversation ownership and get full data
    const conversation = await prisma.groupConversation.findUnique({
      where: { id: conversationId },
      include: {
        group: {
          include: {
            members: {
              include: {
                character: true
              },
              orderBy: { createdAt: 'asc' }
            }
          }
        },
        model: true,
        characterConversations: {
          include: {
            character: true
          }
        }
      }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.userId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get user info for persona name
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        personalities: {
          take: 1,
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    const personaName = user?.personalities?.[0]?.name || user?.name || 'User';

    // Format user message with persona name prefix
    const formattedUserMessage = formatMessageWithName(personaName, content.trim());

    // Get model name
    const modelName = conversation.model?.name || process.env.AI_MODEL || 'gpt-4o-mini';
    console.log('🤖 Using model:', modelName);

    // Save user message with name prefix
    const userMessage = await prisma.groupMessage.create({
      data: {
        groupConversationId: conversationId,
        content: formattedUserMessage,
        senderType: 'USER'
      }
    });

    console.log('✅ User message saved:', userMessage.id);

    const characterReplies = [];
    const characters = conversation.group.members.map(m => m.character);

    // Each character responds in sequence
    for (let i = 0; i < characters.length; i++) {
      const currentCharacter = characters[i];
      
      console.log(`🎭 Processing response for character ${i + 1}/${characters.length}: ${currentCharacter.name}`);

      // Get this character's conversation history
      const charConv = conversation.characterConversations.find(
        cc => cc.characterId === currentCharacter.id
      );

      if (!charConv) {
        console.warn('⚠️ No conversation history found for:', currentCharacter.name);
        continue;
      }

      let history = Array.isArray(charConv.conversationHistory) 
        ? [...charConv.conversationHistory]
        : [];

      // Add user message to this character's history with name prefix
      history.push({
        role: 'user',
        content: formattedUserMessage,
        name: personaName
      });

      // Add all previous character responses from THIS turn as user messages
      for (const reply of characterReplies) {
        history.push({
          role: 'user',
          content: reply.content,
          name: reply.characterName
        });
      }

      // PERIODIC SYSTEM PROMPT INJECTION - Every (number of characters * 5) messages
      const reminderInterval = calculateReminderInterval(characters.length);
      const nonSystemMessages = history.filter((m) => m.role !== 'system');
      const messageCount = nonSystemMessages.length;

      if (messageCount > 0 && messageCount % reminderInterval === 0) {
        const reminderPrompt = buildReminderPrompt(currentCharacter, characters, personaName);

        history.splice(history.length - 1, 0, {
          role: 'system',
          content: reminderPrompt
        });

        console.log(`📌 Injected system reminder for ${currentCharacter.name} at message ${messageCount} (interval: ${reminderInterval})`);
      }

      console.log(`📤 Sending request to AI for ${currentCharacter.name}...`);
      console.log(`📊 History length: ${history.length} messages`);

      // Get AI response using the chat service
      try {
        const aiResponse = await sendChatRequest(history, modelName);
        
        // Extract AI content
        let aiContent;
        if (aiResponse.choices?.[0]?.message) {
          aiContent = aiResponse.choices[0].message.content;
        } else if (aiResponse.reply) {
          aiContent = aiResponse.reply;
        } else if (typeof aiResponse === 'string') {
          aiContent = aiResponse;
        } else {
          throw new Error('Unexpected AI response format');
        }

        console.log(`🔍 Raw AI response for ${currentCharacter.name}:`, aiContent?.substring(0, 100));

        // 🆕 POST-PROCESSING: Remove any dialogue from other characters or user
        aiContent = cleanCharacterResponse(aiContent, currentCharacter.name, characters, personaName);

        console.log(`🧹 Cleaned AI response for ${currentCharacter.name}:`, aiContent?.substring(0, 100));

        // Ensure AI response has character name prefix (this will also normalize any existing prefix)
        aiContent = formatMessageWithName(currentCharacter.name, aiContent);

        console.log(`✅ Final formatted response for ${currentCharacter.name}:`, aiContent?.substring(0, 100));
        
        // Save character message to database with name prefix
        const characterMessage = await prisma.groupMessage.create({
          data: {
            groupConversationId: conversationId,
            content: aiContent,
            senderType: 'CHARACTER',
            characterId: currentCharacter.id
          },
          include: {
            character: {
              select: {
                id: true,
                name: true,
                imageUrl: true
              }
            }
          }
        });

        // Update this character's history with their response
        history.push({
          role: 'assistant',
          content: aiContent,
          name: currentCharacter.name
        });

        // Save updated history for this character
        await prisma.characterConversation.updateMany({
          where: {
            groupConversationId: conversationId,
            characterId: currentCharacter.id
          },
          data: {
            conversationHistory: history
          }
        });

        console.log(`✅ Updated history for ${currentCharacter.name}`);

        // Store reply for next character to see
        characterReplies.push({
          characterName: currentCharacter.name,
          content: aiContent,
          message: characterMessage
        });

      } catch (aiError) {
        console.error(`❌ AI Error for character ${currentCharacter.name}:`, aiError);
        
        // Create error message with name prefix
        const errorContent = formatMessageWithName(currentCharacter.name, `*couldn't respond at the moment.*`);
        
        const errorMessage = await prisma.groupMessage.create({
          data: {
            groupConversationId: conversationId,
            content: errorContent,
            senderType: 'SYSTEM',
            characterId: currentCharacter.id
          },
          include: {
            character: {
              select: {
                id: true,
                name: true,
                imageUrl: true
              }
            }
          }
        });

        characterReplies.push({
          characterName: currentCharacter.name,
          content: errorMessage.content,
          message: errorMessage
        });
      }
    }

    // Update all OTHER characters' histories with messages from this turn
    // Each character needs to see other characters' responses as "user" messages
    for (let i = 0; i < characters.length; i++) {
      const currentCharacter = characters[i];
      
      const charConv = conversation.characterConversations.find(
        cc => cc.characterId === currentCharacter.id
      );

      if (!charConv) continue;

      let history = Array.isArray(charConv.conversationHistory) 
        ? [...charConv.conversationHistory]
        : [];

      // Add all OTHER characters' responses as user messages
      for (const reply of characterReplies) {
        if (reply.characterName !== currentCharacter.name) {
          history.push({
            role: 'user',
            content: reply.content,
            name: reply.characterName
          });
        }
      }

      // Update history
      await prisma.characterConversation.updateMany({
        where: {
          groupConversationId: conversationId,
          characterId: currentCharacter.id
        },
        data: {
          conversationHistory: history
        }
      });
    }

    // Update conversation timestamp
    await prisma.groupConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    });

    console.log('🎉 All character responses completed and histories synced');

    res.json({
      userMessage,
      characterReplies: characterReplies.map(r => r.message)
    });

  } catch (error) {
    console.error('❌ Send Group Message Error:', error);
    res.status(500).json({ 
      error: 'Failed to send message', 
      details: error.message 
    });
  }
};

// Reset group conversation
export const resetGroupConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const conversation = await prisma.groupConversation.findUnique({
      where: { id: conversationId },
      include: {
        group: {
          include: {
            members: {
              include: {
                character: true
              },
              orderBy: { createdAt: 'asc' }
            }
          }
        }
      }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.userId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    console.log('🔄 Resetting group conversation:', conversationId);

    // Get user info for persona
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        personalities: {
          take: 1,
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    const personaName = user?.personalities?.[0]?.name || user?.name || 'User';
    const personaDescription = user?.personalities?.[0]?.description || '';

    // Delete all messages
    await prisma.groupMessage.deleteMany({
      where: { groupConversationId: conversationId }
    });

    console.log('✅ Messages deleted');

    const characters = conversation.group.members.map(m => m.character);

    // Reset each character's conversation history
    for (let i = 0; i < characters.length; i++) {
      const currentCharacter = characters[i];
      const systemPrompt = buildCharacterSystemPrompt(currentCharacter, conversation.group, personaName, personaDescription);
      
      // Build initial history for this character
      const history = [
        {
          role: 'system',
          content: systemPrompt
        }
      ];

      // Add welcome messages from all characters with name prefixes
      for (let j = 0; j < characters.length; j++) {
        const otherCharacter = characters[j];
        const formattedWelcome = formatMessageWithName(otherCharacter.name, otherCharacter.welcomeText);
        
        if (i === j) {
          // This character's own welcome message
          history.push({
            role: 'assistant',
            content: formattedWelcome,
            name: otherCharacter.name
          });
        } else {
          // Other characters' welcome messages as user messages
          history.push({
            role: 'user',
            content: formattedWelcome,
            name: otherCharacter.name
          });
        }
      }

      // Update history
      await prisma.characterConversation.updateMany({
        where: {
          groupConversationId: conversationId,
          characterId: currentCharacter.id
        },
        data: {
          conversationHistory: history
        }
      });

      console.log('✅ Reset history for:', currentCharacter.name);
    }

    // Re-add welcome messages to GroupMessage table with name prefixes
    for (const member of conversation.group.members) {
      const formattedWelcome = formatMessageWithName(member.character.name, member.character.welcomeText);
      
      await prisma.groupMessage.create({
        data: {
          groupConversationId: conversationId,
          content: formattedWelcome,
          senderType: 'CHARACTER',
          characterId: member.characterId
        }
      });
    }

    res.json({ message: 'Group conversation reset successfully' });
  } catch (error) {
    console.error('❌ Reset Group Conversation Error:', error);
    res.status(500).json({ 
      error: 'Failed to reset conversation', 
      details: error.message 
    });
  }
};

// Update group conversation background
export const updateGroupBackground = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { backgroundUrl } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const conversation = await prisma.groupConversation.findUnique({
      where: { id: conversationId }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.userId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const updated = await prisma.groupConversation.update({
      where: { id: conversationId },
      data: { backgroundUrl }
    });

    res.json(updated);
  } catch (error) {
    console.error('❌ Update Background Error:', error);
    res.status(500).json({ 
      error: 'Failed to update background', 
      details: error.message 
    });
  }
};

// Update group conversation model
export const updateGroupModel = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { modelId } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const conversation = await prisma.groupConversation.findUnique({
      where: { id: conversationId }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.userId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Verify model exists
    const model = await prisma.model.findUnique({
      where: { id: modelId }
    });

    if (!model) {
      return res.status(404).json({ error: 'Model not found' });
    }

    const updated = await prisma.groupConversation.update({
      where: { id: conversationId },
      data: { modelId },
      include: { model: true }
    });

    console.log('✅ Model updated to:', model.displayName);
    res.json(updated);
  } catch (error) {
    console.error('❌ Update Model Error:', error);
    res.status(500).json({ 
      error: 'Failed to update model', 
      details: error.message 
    });
  }
};

// Delete group message (and all after it)
export const deleteGroupMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const message = await prisma.groupMessage.findUnique({
      where: { id: messageId },
      include: {
        groupConversation: true
      }
    });

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (message.groupConversation.userId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Delete this message and all after it
    await prisma.groupMessage.deleteMany({
      where: {
        groupConversationId: message.groupConversationId,
        timestamp: {
          gte: message.timestamp
        }
      }
    });

    console.log('✅ Messages deleted from:', message.timestamp);

    res.json({ message: 'Messages deleted successfully' });
  } catch (error) {
    console.error('❌ Delete Message Error:', error);
    res.status(500).json({ 
      error: 'Failed to delete message', 
      details: error.message 
    });
  }
};