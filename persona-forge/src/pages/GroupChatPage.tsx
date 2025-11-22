import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  groupApi,
  groupChatApi,
  modelApi,
  personalityApi,
} from "@/lib/api";
import { authService } from "@/lib/auth";
import GroupChatHeader from "@/components/GroupChatHeader";
import GroupChatMessages from "@/components/GroupChatMessages";
import GroupChatInput from "@/components/GroupChatInput";
import GroupChatSettingsDialog from "@/components/GroupChatSettingsDialog";

interface GroupMessage {
  id: string;
  content: string;
  senderType: "USER" | "CHARACTER" | "SYSTEM";
  timestamp: Date;
  character?: {
    id: string;
    name: string;
    imageUrl?: string;
  };
}

const GroupChatPage = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string>("");
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [backgroundImage, setBackgroundImage] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [models, setModels] = useState<any[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [selectedModelName, setSelectedModelName] = useState<string>("");
  const [personalities, setPersonalities] = useState<any[]>([]);
  const [selectedPersona, setSelectedPersona] = useState<string>("");

  useEffect(() => {
    if (groupId) {
      initializeGroupChat();
    }
  }, [groupId]);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const modelsData = await modelApi.getAll();
        setModels(modelsData);
        
        if (modelsData.length > 0 && !selectedModel) {
          const defaultModel = modelsData[0];
          setSelectedModel(defaultModel.id);
          setSelectedModelName(defaultModel.name);
        }
      } catch (error) {
        console.error("Error fetching models:", error);
        toast.error("Failed to load AI models");
      }
    };

    fetchModels();
  }, []);

  useEffect(() => {
    const fetchPersonalities = async () => {
      try {
        const currentUser = authService.getUser();
        if (!currentUser?.id) return;

        const personalitiesData = await personalityApi.getAll(currentUser.id);
        setPersonalities(personalitiesData);

        if (personalitiesData.length > 0 && !selectedPersona) {
          setSelectedPersona(personalitiesData[0].id);
        }
      } catch (error) {
        console.error("Error fetching personalities:", error);
        toast.error("Failed to load personalities");
      }
    };

    fetchPersonalities();
  }, []);

  const initializeGroupChat = async () => {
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

      // Fetch group data
      const groupData = await groupApi.getById(groupId!);
      setGroup(groupData);

      // Get or create conversation
      const conversation = await groupChatApi.getOrCreateConversation(groupId!);
      setConversationId(conversation.id);

      // Set model from conversation
      if (conversation.model) {
        setSelectedModel(conversation.model.id);
        setSelectedModelName(conversation.model.name);
      }

      if (conversation.backgroundUrl) {
        setBackgroundImage(conversation.backgroundUrl);
      }

      // Fetch messages
      const messagesData = await groupChatApi.getMessages(conversation.id);
      const formattedMessages: GroupMessage[] = messagesData.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        senderType: msg.senderType,
        timestamp: new Date(msg.timestamp),
        character: msg.character,
      }));

      setMessages(formattedMessages);
    } catch (error) {
      console.error("Error initializing group chat:", error);
      toast.error("Failed to load group chat");
      navigate("/groups");
    } finally {
      setPageLoading(false);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading || !conversationId) return;

    const currentInput = inputValue.trim();
    setInputValue("");
    setIsLoading(true);

    // Add user message optimistically
    const tempUserMessage: GroupMessage = {
      id: `temp-user-${Date.now()}`,
      content: currentInput,
      senderType: "USER",
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);

    try {
      const response = await groupChatApi.sendMessage(
        conversationId,
        currentInput,
        selectedModelName
      );

      // Refresh messages from server to get all character responses
      const messagesData = await groupChatApi.getMessages(conversationId);
      const formattedMessages: GroupMessage[] = messagesData.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        senderType: msg.senderType,
        timestamp: new Date(msg.timestamp),
        character: msg.character,
      }));

      setMessages(formattedMessages);
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");

      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMessage.id));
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
          await groupChatApi.updateBackground(conversationId, backgroundUrl);
          toast.success("Background updated!");
        } catch (error) {
          console.error("Error updating background:", error);
          toast.error("Failed to save background");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResetChat = async () => {
    try {
      await groupChatApi.reset(conversationId);

      const messagesData = await groupChatApi.getMessages(conversationId);
      const formattedMessages: GroupMessage[] = messagesData.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        senderType: msg.senderType,
        timestamp: new Date(msg.timestamp),
        character: msg.character,
      }));

      setMessages(formattedMessages);
      toast.success("Group chat reset!");
    } catch (error) {
      console.error("Error resetting chat:", error);
      toast.error("Failed to reset chat");
    }
  };

  const handleModelChange = async (modelId: string) => {
    try {
      await groupChatApi.updateModel(conversationId, modelId);
      setSelectedModel(modelId);

      const selectedModelData = models.find((m) => m.id === modelId);
      if (selectedModelData) {
        setSelectedModelName(selectedModelData.name);
        toast.success(`Model changed to ${selectedModelData.displayName}`);
      }
    } catch (error) {
      console.error("Error changing model:", error);
      toast.error("Failed to change model");
    }
  };

  const handlePersonaChange = (personaId: string) => {
    setSelectedPersona(personaId);
    const selectedPersonality = personalities.find((p) => p.id === personaId);
    if (selectedPersonality) {
      toast.success(`Persona changed to ${selectedPersonality.name}`);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await groupChatApi.deleteMessage(messageId);

      // Refresh messages
      const messagesData = await groupChatApi.getMessages(conversationId);
      const formattedMessages: GroupMessage[] = messagesData.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        senderType: msg.senderType,
        timestamp: new Date(msg.timestamp),
        character: msg.character,
      }));

      setMessages(formattedMessages);
      toast.success("Messages deleted!");
    } catch (error) {
      console.error("Error deleting messages:", error);
      toast.error("Failed to delete messages");
    }
  };

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading group chat...</p>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Group not found</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <GroupChatHeader
        group={group}
        onBackClick={() => navigate("/groups")}
        onSettingsClick={() => setSettingsOpen(true)}
      />

      <GroupChatMessages
        messages={messages}
        isLoading={isLoading}
        backgroundImage={backgroundImage}
        onDeleteMessage={handleDeleteMessage}
      />

      <GroupChatInput
        value={inputValue}
        isLoading={isLoading}
        onChange={setInputValue}
        onSend={handleSend}
      />

      <GroupChatSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        group={group}
        models={models}
        selectedModel={selectedModel}
        personalities={personalities}
        selectedPersona={selectedPersona}
        onPersonaChange={handlePersonaChange}
        onBackgroundChange={handleBackgroundChange}
        onResetChat={handleResetChat}
        onModelChange={handleModelChange}
      />
    </div>
  );
};

export default GroupChatPage;