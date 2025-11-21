import { sendChatRequest } from "../services/chatService.js";
import prisma from '../config/database.js';

export const handleChat = async (req, res) => {
  try {
    const { messages, conversationId, characterId } = req.body;

    if (!messages || messages.length === 0) {
      return res.status(400).json({ error: "Messages are required" });
    }

    // 🆕 Get the model from conversation
    let modelName = process.env.AI_MODEL || "default-model"; // Fallback
    
    if (conversationId) {
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: { model: true }
      });
      
      if (conversation && conversation.model) {
        modelName = conversation.model.name;
        console.log(`🤖 Using model: ${conversation.model.displayName} (${modelName})`);
      } else {
        console.log(`⚠️ No model found for conversation, using default: ${modelName}`);
      }
    }

    console.log("📨 Incoming chat request:", {
      messageCount: messages.length,
      conversationId,
      characterId,
      model: modelName
    });

    // 🆕 Pass model name to chat service
    const aiResponse = await sendChatRequest(messages, modelName);

    // Extract AI content
    let aiContent;
    if (aiResponse.choices?.[0]?.message) {
      aiContent = aiResponse.choices[0].message.content;
    } else if (aiResponse.reply) {
      aiContent = aiResponse.reply;
    } else if (typeof aiResponse === 'string') {
      aiContent = aiResponse;
    } else {
      throw new Error("Unexpected AI response format");
    }

    console.log("🤖 AI Response received, length:", aiContent?.length);

    // Save messages if conversationId provided
    if (conversationId) {
      const userMessage = messages[messages.length - 1];
      
      if (userMessage.role === 'user') {
        await prisma.message.create({
          data: {
            conversationId,
            content: userMessage.content,
            sender: 'USER',
          },
        });
      }

      await prisma.message.create({
        data: {
          conversationId,
          content: aiContent,
          sender: 'CHARACTER',
        },
      });

      await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      if (characterId) {
        await prisma.character.update({
          where: { id: characterId },
          data: { lastMessageDate: new Date() },
        });
      }
    }

    res.json(aiResponse);
  } catch (error) {
    console.error("❌ Chat Error:", error);
    res.status(500).json({ 
      error: "Failed to process chat request",
      details: error.message 
    });
  }
};