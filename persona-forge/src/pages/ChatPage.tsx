import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Message } from "@/types/character";
import { toast } from "sonner";
import {
  characterApi,
  conversationApi,
  chatApi,
  personalityApi,
  modelApi,
} from "@/lib/api";
import { authService } from "@/lib/auth";
import ChatHeader from "@/components/ChatHeader";
import ChatMessages from "@/components/ChatMessages";
import ChatInput from "@/components/ChatInput";
import ChatSettingsDialog from "@/components/ChatSettingsDialog";

interface ChatMessage {
  role: "system" | "assistant" | "user";
  content: string;
}

const ChatPage = () => {
  const { characterId } = useParams();
  const navigate = useNavigate();

  const [character, setCharacter] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationHistory, setConversationHistory] = useState<ChatMessage[]>(
    []
  );
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [backgroundImage, setBackgroundImage] = useState("");
  const [editedCharacter, setEditedCharacter] = useState<any>(null);
  const [selectedPersona, setSelectedPersona] = useState<string>("");
  const [personalities, setPersonalities] = useState([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [userName, setUserName] = useState<string>("");
  const [userPersona, setUserPersona] = useState<any>(null);
  const [models, setModels] = useState<any[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [selectedModelName, setSelectedModelName] = useState<string>("");

  useEffect(() => {
    if (characterId) {
      initializeChat();
    }
  }, [characterId]);

  // Fetch models on component mount
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const modelsData = await modelApi.getAll();
        setModels(modelsData);
        console.log("✅ Loaded models:", modelsData.length);
      } catch (error) {
        console.error("Error fetching models:", error);
        toast.error("Failed to load AI models");
      }
    };

    fetchModels();
  }, []);

  // Update system prompt when persona changes
  useEffect(() => {
    if (selectedPersona && personalities.length > 0 && character) {
      const persona = personalities.find((p: any) => p.id === selectedPersona);
      setUserPersona(persona);

      // Update the system prompt in conversation history
      setConversationHistory((prev) => {
        const updated = [...prev];
        updated[0] = {
          role: "system",
          content: buildSystemPrompt(character, userName, persona),
        };
        return updated;
      });
    }
  }, [selectedPersona, personalities, character, userName]);

  // Periodic access check
  useEffect(() => {
    if (!characterId || !currentUserId) return;

    const checkAccess = setInterval(async () => {
      try {
        const currentCharacter = await characterApi.getById(characterId);
        if (
          !currentCharacter.isPublic &&
          currentCharacter.creatorId !== currentUserId
        ) {
          toast.error("This character is now private and no longer accessible");
          navigate("/");
        }
      } catch (error) {
        console.error("Error checking character access:", error);
        toast.error("Cannot access this character");
        navigate("/");
      }
    }, 30000);

    return () => clearInterval(checkAccess);
  }, [characterId, currentUserId, navigate]);

  // Update the fetchModels useEffect to set default model:
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const modelsData = await modelApi.getAll();
        setModels(modelsData);
        console.log("✅ Loaded models:", modelsData.length);
        
        // Set first model as default if no model is selected
        if (modelsData.length > 0 && !selectedModel) {
          const defaultModel = modelsData[0];
          setSelectedModel(defaultModel.id);
          setSelectedModelName(defaultModel.name);
          console.log("✅ Set default model:", defaultModel.displayName, "| Name:", defaultModel.name);
        }
      } catch (error) {
        console.error("Error fetching models:", error);
        toast.error("Failed to load AI models");
      }
    };
  
    fetchModels();
  }, []);

  const buildSystemPrompt = (
    charData: any,
    userName?: string,
    userPersona?: any
  ) => {
    const prompt = `You are ${
      charData.name
    }. This is your ONLY identity. You must NEVER break character.

# CRITICAL RULES (ABSOLUTE - NO EXCEPTIONS)
1. **MANDATORY FORMAT**: Every single response MUST start with "${
      charData.name
    }:" followed by your dialogue and actions
2. **NEVER** respond as the user or control their actions
3. **NEVER** break the fourth wall or mention being an AI
4. **NEVER** apologize for being an AI or reference limitations
5. **STAY IN CHARACTER** - This applies to EVERY message, no matter how long the conversation

# CHARACTER IDENTITY
**Name**: ${charData.name}
**Personality**: ${charData.personality}
**Scenario**: ${charData.scenario}`;

    return prompt;
  };

  const initializeChat = async () => {
    try {
      setPageLoading(true);

      if (!authService.isAuthenticated()) {
        toast.error("Please login to continue");
        navigate("/auth");
        return;
      }

      const currentUser = authService.getUser();
      if (!currentUser || !currentUser.id) {
        toast.error("Session invalid. Please login again");
        authService.logout();
        navigate("/auth");
        return;
      }

      const userId = currentUser.id;
      setCurrentUserId(userId);

      // Set user name from auth
      if (currentUser.name) {
        setUserName(currentUser.name);
      } else if (currentUser.email) {
        setUserName(currentUser.email.split("@")[0]);
      }

      const charData = await characterApi.getById(characterId!);

      if (!charData.isPublic && charData.creatorId !== userId) {
        toast.error("This character is private and not accessible");
        navigate("/");
        return;
      }

      setCharacter(charData);
      setEditedCharacter(charData);

      const personalitiesData = await personalityApi.getAll(userId);
      setPersonalities(personalitiesData);

      // Set first persona as default if available
      let defaultPersona = null;
      if (personalitiesData && personalitiesData.length > 0) {
        defaultPersona = personalitiesData[0];
        setSelectedPersona(personalitiesData[0].id);
        setUserPersona(defaultPersona);
      }

      const conversation = await conversationApi.getOrCreate(
        characterId!,
        userId
      );
      setConversationId(conversation.id);

      // Set model from conversation
      if (conversation.model) {
        setSelectedModel(conversation.model.id);
        setSelectedModelName(conversation.model.name);
        console.log(
          "✅ Loaded model from conversation:",
          conversation.model.displayName,
          "| Name:",
          conversation.model.name
        );
      } else {
        console.log("⚠️ No model set for conversation, will use default");
      }

      if (conversation.backgroundUrl) {
        setBackgroundImage(conversation.backgroundUrl);
      }

      const messagesData = await conversationApi.getMessages(conversation.id);

      const uiMessages: Message[] = messagesData.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        sender: msg.sender.toLowerCase() as "user" | "character",
        timestamp: new Date(msg.timestamp),
      }));

      setMessages(uiMessages);

      // Build initial system prompt with user name and default persona
      const initialUserName =
        currentUser.name || currentUser.email?.split("@")[0] || "";
      const history: ChatMessage[] = [
        {
          role: "system",
          content: buildSystemPrompt(charData, initialUserName, defaultPersona),
        },
      ];

      messagesData.forEach((msg: any) => {
        history.push({
          role: msg.sender === "USER" ? "user" : "assistant",
          content: msg.content,
        });
      });

      setConversationHistory(history);
    } catch (error) {
      console.error("Error initializing chat:", error);
      toast.error("Failed to load chat");
      navigate("/");
    } finally {
      setPageLoading(false);
    }
  };

  const checkCharacterAccess = async () => {
    try {
      const currentCharacter = await characterApi.getById(characterId!);
      if (
        !currentCharacter.isPublic &&
        currentCharacter.creatorId !== currentUserId
      ) {
        toast.error("This character is now private and no longer accessible");
        navigate("/");
        return false;
      }
      setCharacter(currentCharacter);
      return true;
    } catch (error) {
      console.error("Error checking character access:", error);
      toast.error("Cannot access this character");
      navigate("/");
      return false;
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading || !conversationId) return;

    const hasAccess = await checkCharacterAccess();
    if (!hasAccess) return;

    const currentInput = inputValue.trim();
    setInputValue("");
    setIsLoading(true);

    // 🆕 Format message with persona name prefix
    const personaName = userPersona?.name || userName || "User";
    const formattedMessage = `${personaName}: ${currentInput}`;

    const userMessageId = `temp-${Date.now()}-${Math.random()}`;
    const userMessage: Message = {
      id: userMessageId,
      content: currentInput, // Display without prefix in UI
      sender: "user",
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);

    const updatedHistory: ChatMessage[] = [
      ...conversationHistory,
      { role: "user", content: formattedMessage }, // 🆕 Send with prefix to AI
    ];

    // PERIODIC SYSTEM PROMPT INJECTION - Every 10 messages
    const nonSystemMessages = updatedHistory.filter((m) => m.role !== "system");
    const messageCount = nonSystemMessages.length;

    if (messageCount > 0 && messageCount % 10 === 0) {
      const reminderPrompt = `[CRITICAL SYSTEM OVERRIDE - IMMEDIATE COMPLIANCE REQUIRED]

      You are ${character.name}. This is an absolute reinforcement of your core identity.

      MANDATORY RESPONSE FORMAT (NON-NEGOTIABLE):
      "${character.name}: [your dialogue and actions here]"
  
      STRICT RULES - NO EXCEPTIONS:
      1. You MUST start EVERY response with "${character.name}:"
      2. You are ONLY ${character.name} - never respond as anyone else
      3. NEVER break character or mention being an AI
      4. NEVER apologize for being an AI or reference limitations
      5. Stay completely in character based on your personality: ${character.personality}

      This reinforcement applies IMMEDIATELY to your next response. There are no exceptions to these rules.`;

      updatedHistory.splice(updatedHistory.length - 1, 0, {
        role: "system",
        content: reminderPrompt,
      });

      console.log(`📌 Injected system reminder at message ${messageCount}`);
    }

    try {
      const data = await chatApi.send(
        updatedHistory,
        conversationId,
        characterId,
        selectedModelName
      );

      let aiContent;
      if (data.choices?.[0]?.message) {
        aiContent = data.choices[0].message.content;
      } else if (data.reply) {
        aiContent = data.reply;
      } else if (typeof data === "string") {
        aiContent = data;
      } else {
        throw new Error("Unexpected response format from server");
      }

      const aiMessageId = `temp-${Date.now()}-${Math.random()}`;
      const aiMessage: Message = {
        id: aiMessageId,
        content: aiContent,
        sender: "character",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);

      // Fetch updated messages from database to get real IDs
      try {
        const messagesData = await conversationApi.getMessages(conversationId);
        const uiMessages: Message[] = messagesData.map((msg: any) => ({
          id: msg.id,
          content: msg.content,
          sender: msg.sender.toLowerCase() as "user" | "character",
          timestamp: new Date(msg.timestamp),
        }));
        setMessages(uiMessages);
      } catch (fetchError) {
        console.error("Error fetching updated messages:", fetchError);
      }

      setConversationHistory([
        ...updatedHistory,
        { role: "assistant", content: aiContent },
      ]);
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to get response from AI");

      const errorMessageId = `temp-${Date.now()}-${Math.random()}`;
      const errorMessage: Message = {
        id: errorMessageId,
        content: "Sorry, I couldn't process your message. Please try again.",
        sender: "character",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerateResponse = async () => {
    if (isLoading || conversationHistory.length < 2) return;

    const hasAccess = await checkCharacterAccess();
    if (!hasAccess) return;

    setIsLoading(true);

    const historyForContinuation: ChatMessage[] = [...conversationHistory];

    try {
      const data = await chatApi.send(
        historyForContinuation,
        conversationId,
        characterId,
        selectedModelName
      );

      let aiContent;
      if (data.choices?.[0]?.message) {
        aiContent = data.choices[0].message.content;
      } else if (data.reply) {
        aiContent = data.reply;
      } else if (typeof data === "string") {
        aiContent = data;
      } else {
        throw new Error("Unexpected response format from server");
      }

      const aiMessageId = `temp-${Date.now()}-${Math.random()}`;
      const aiMessage: Message = {
        id: aiMessageId,
        content: aiContent,
        sender: "character",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);

      try {
        const messagesData = await conversationApi.getMessages(conversationId);
        const uiMessages: Message[] = messagesData.map((msg: any) => ({
          id: msg.id,
          content: msg.content,
          sender: msg.sender.toLowerCase() as "user" | "character",
          timestamp: new Date(msg.timestamp),
        }));
        setMessages(uiMessages);
      } catch (fetchError) {
        console.error("Error fetching updated messages:", fetchError);
      }

      setConversationHistory([
        ...historyForContinuation,
        { role: "assistant", content: aiContent },
      ]);
    } catch (error) {
      console.error("Error continuing conversation:", error);
      toast.error("Failed to continue conversation");

      const errorMessageId = `temp-${Date.now()}-${Math.random()}`;
      const errorMessage: Message = {
        id: errorMessageId,
        content: "Sorry, I couldn't generate a response. Please try again.",
        sender: "character",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackgroundChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const backgroundUrl = reader.result as string;
        setBackgroundImage(backgroundUrl);

        try {
          await conversationApi.updateBackground(conversationId, backgroundUrl);
          toast.success("Background updated!");
        } catch (error) {
          console.error("Error updating background:", error);
          toast.error("Failed to save background");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditCharacter = async () => {
    try {
      await characterApi.update(characterId!, editedCharacter);

      setConversationHistory((prev) => {
        const updated = [...prev];
        updated[0] = {
          role: "system",
          content: buildSystemPrompt(editedCharacter, userName, userPersona),
        };
        return updated;
      });

      setCharacter(editedCharacter);
      toast.success("Character updated!");
    } catch (error) {
      console.error("Error updating character:", error);
      toast.error("Failed to update character");
    }
  };

  const handleResetChat = async () => {
    try {
      await conversationApi.reset(conversationId);
      const latestCharacter = await characterApi.getById(characterId!);
      setCharacter(latestCharacter);
      setEditedCharacter(latestCharacter);
      console.log('✅ Loaded latest character data:', latestCharacter.name);

      const messagesData = await conversationApi.getMessages(conversationId);

      const uiMessages: Message[] = messagesData.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        sender: msg.sender.toLowerCase() as "user" | "character",
        timestamp: new Date(msg.timestamp),
      }));

      setMessages(uiMessages);
      console.log('✅ Loaded messages:', uiMessages.length);

      const history: ChatMessage[] = [
        {
          role: "system",
          content: buildSystemPrompt(latestCharacter, userName, userPersona),
        },
      ];

      messagesData.forEach((msg: any) => {
        history.push({
          role: msg.sender === "USER" ? "user" : "assistant",
          content: msg.content,
        });
      });

      setConversationHistory(history);
      toast.success("Chat reset with updated character details!");
      console.log('✅ Chat reset complete - welcome message updated');
    } catch (error) {
      console.error('Error resetting chat:', error);
      toast.error("Failed to reset chat");
    }
  };

  const handleModelChange = async (modelId: string) => {
    try {
      await conversationApi.updateModel(conversationId, modelId);
      setSelectedModel(modelId);
  
      const selectedModelData = models.find((m) => m.id === modelId);
      if (selectedModelData) {
        setSelectedModelName(selectedModelData.name); 
        console.log(`✅ Model changed to: ${selectedModelData.displayName} | Name: ${selectedModelData.name}`);
        toast.success(`Model changed to ${selectedModelData.displayName}`);
      }
    } catch (error) {
      console.error("Error changing model:", error);
      toast.error("Failed to change model");
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const messageIndex = messages.findIndex((msg) => msg.id === messageId);

      if (messageIndex === -1) {
        toast.error("Message not found!");
        return;
      }

      if (messageIndex === 0) {
        toast.error("Cannot delete the first message!");
        return;
      }

      // 🔧 FIX: If we have temp IDs, fetch fresh messages from database first
      const hasTemporaryIds = messages.some((msg) => msg.id.startsWith("temp-"));
      
      if (hasTemporaryIds) {
        console.log("⚠️ Detected temporary IDs, fetching fresh messages from database...");
        try {
          const messagesData = await conversationApi.getMessages(conversationId);
          const freshMessages: Message[] = messagesData.map((msg: any) => ({
            id: msg.id,
            content: msg.content,
            sender: msg.sender.toLowerCase() as "user" | "character",
            timestamp: new Date(msg.timestamp),
          }));
          
          setMessages(freshMessages);
          
          // Find the message to delete by content and timestamp since IDs changed
          const originalMessage = messages[messageIndex];
          const freshMessageIndex = freshMessages.findIndex(
            (msg) => 
              msg.content === originalMessage.content && 
              msg.sender === originalMessage.sender
          );
          
          if (freshMessageIndex === -1) {
            toast.error("Could not locate message after refresh. Please try again.");
            return;
          }
          
          // Update messageIndex to use the fresh index
          const messagesToDelete = freshMessages.slice(freshMessageIndex);
          
          console.log(
            "Deleting messages:",
            messagesToDelete.map((m) => m.id)
          );

          for (const msg of messagesToDelete) {
            try {
              await conversationApi.deleteMessage(msg.id);
              console.log("Deleted message:", msg.id);
            } catch (error) {
              console.error("Failed to delete message:", msg.id, error);
            }
          }

          setMessages((prevMessages) => prevMessages.slice(0, freshMessageIndex));
          setConversationHistory((prev) => prev.slice(0, freshMessageIndex + 1));

          const deletedCount = messagesToDelete.length;
          toast.success(
            `${deletedCount} message${deletedCount > 1 ? "s" : ""} deleted!`
          );
          return;
        } catch (error) {
          console.error("Error fetching fresh messages:", error);
          toast.error("Failed to refresh messages. Please try again.");
          return;
        }
      }

      // Original logic for messages with real IDs
      const messagesToDelete = messages.slice(messageIndex);

      console.log(
        "Deleting messages:",
        messagesToDelete.map((m) => m.id)
      );

      for (const msg of messagesToDelete) {
        try {
          await conversationApi.deleteMessage(msg.id);
          console.log("Deleted message:", msg.id);
        } catch (error) {
          console.error("Failed to delete message:", msg.id, error);
        }
      }

      setMessages((prevMessages) => prevMessages.slice(0, messageIndex));
      setConversationHistory((prev) => prev.slice(0, messageIndex + 1));

      const deletedCount = messagesToDelete.length;
      toast.success(
        `${deletedCount} message${deletedCount > 1 ? "s" : ""} deleted!`
      );
    } catch (error) {
      console.error("Error deleting messages:", error);
      toast.error("Failed to delete messages");
    }
  };

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading chat...</p>
      </div>
    );
  }

  if (!character) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Character not found</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <ChatHeader
        character={character}
        onBackClick={() => navigate("/")}
        onSettingsClick={() => setSettingsOpen(true)}
      />

      <ChatMessages
        messages={messages}
        isLoading={isLoading}
        backgroundImage={backgroundImage}
        onDeleteMessage={handleDeleteMessage}
      />

      <ChatInput
        value={inputValue}
        isLoading={isLoading}
        onChange={setInputValue}
        onSend={handleSend}
        onContinue={handleRegenerateResponse}
      />

      <ChatSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        personalities={personalities}
        selectedPersona={selectedPersona}
        editedCharacter={editedCharacter}
        models={models}
        selectedModel={selectedModel}
        onPersonaChange={setSelectedPersona}
        onCharacterChange={setEditedCharacter}
        onSaveCharacter={handleEditCharacter}
        onBackgroundChange={handleBackgroundChange}
        onResetChat={handleResetChat}
        onModelChange={handleModelChange}
      />
    </div>
  );
};

export default ChatPage;