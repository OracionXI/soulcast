import { authService } from './auth';
import { API_BASE_URL } from './config';

const getAuthHeaders = () => {
  const token = authService.getToken();
  console.log('🔑 Token being sent:', token ? 'YES (exists)' : 'NO (missing)');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
};

// Character API
export const characterApi = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/characters`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Failed to fetch characters');
    }
    return response.json();
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/characters/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch character');
    return response.json();
  },

  create: async (data: any) => {
    const response = await fetch(`${API_BASE_URL}/characters`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create character : Data missing or Pic size more than 10mb');
    return response.json();
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_BASE_URL}/characters/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to update character');
    return response.json();
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/characters/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to delete character');
    return response.json();
  },
};

// Personality API
export const personalityApi = {
  getAll: async (userId?: string) => {
    const url = userId 
      ? `${API_BASE_URL}/personalities?userId=${userId}`
      : `${API_BASE_URL}/personalities`;
    const response = await fetch(url, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch personalities');
    return response.json();
  },

  create: async (data: any) => {
    const response = await fetch(`${API_BASE_URL}/personalities`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create personality');
    return response.json();
  },

  update: async (id: string, data: { name: string; description: string }) => {
    const response = await fetch(`${API_BASE_URL}/personalities/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to update personality');
    return response.json();
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/personalities/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to delete personality');
    return response.json();
  },
};

// Model API
export const modelApi = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/models`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch models');
    return response.json();
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/models/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch model');
    return response.json();
  },
};

// Group API
export const groupApi = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/groups`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch groups');
    return response.json();
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/groups/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch group');
    return response.json();
  },

  create: async (data: { 
    name: string; 
    description: string; 
    scenario?: string; 
    characterIds: string[] 
  }) => {
    const response = await fetch(`${API_BASE_URL}/groups`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Failed to create group');
    }
    return response.json();
  },

  update: async (id: string, data: { 
    name?: string; 
    description?: string; 
    scenario?: string; 
    characterIds?: string[] 
  }) => {
    const response = await fetch(`${API_BASE_URL}/groups/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to update group');
    return response.json();
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/groups/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to delete group');
    return response.json();
  },
};

// Group Chat API
export const groupChatApi = {
  getOrCreateConversation: async (groupId: string) => {
    const response = await fetch(`${API_BASE_URL}/group-chat/conversations`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ groupId }),
    });
    if (!response.ok) throw new Error('Failed to get/create group conversation');
    return response.json();
  },

  getMessages: async (conversationId: string) => {
    const response = await fetch(
      `${API_BASE_URL}/group-chat/conversations/${conversationId}/messages`,
      {
        headers: getAuthHeaders(),
      }
    );
    if (!response.ok) throw new Error('Failed to fetch group messages');
    return response.json();
  },

  sendMessage: async (conversationId: string, content: string, model?: string) => {
    const payload: any = {
      conversationId,
      content,
    };

    if (model) {
      payload.model = model;
    }

    const response = await fetch(`${API_BASE_URL}/group-chat/conversations/message`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Failed to send group message');
    return response.json();
  },

  reset: async (conversationId: string) => {
    const response = await fetch(
      `${API_BASE_URL}/group-chat/conversations/${conversationId}/reset`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
      }
    );
    if (!response.ok) throw new Error('Failed to reset group conversation');
    return response.json();
  },

  updateBackground: async (conversationId: string, backgroundUrl: string) => {
    const response = await fetch(
      `${API_BASE_URL}/group-chat/conversations/${conversationId}/background`,
      {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ backgroundUrl }),
      }
    );
    if (!response.ok) throw new Error('Failed to update background');
    return response.json();
  },

  updateModel: async (conversationId: string, modelId: string) => {
    const response = await fetch(
      `${API_BASE_URL}/group-chat/conversations/${conversationId}/model`,
      {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ modelId }),
      }
    );
    if (!response.ok) throw new Error('Failed to update model');
    return response.json();
  },

  deleteMessage: async (messageId: string) => {
    const response = await fetch(
      `${API_BASE_URL}/group-chat/conversations/message/${messageId}`,
      {
        method: 'DELETE',
        headers: getAuthHeaders(),
      }
    );
    if (!response.ok) throw new Error('Failed to delete message');
    return response.json();
  },
};

// Conversation API (1-on-1 chat)
export const conversationApi = {
  getOrCreate: async (characterId: string, userId?: string, personalityId?: string) => {
    const response = await fetch(`${API_BASE_URL}/conversations`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ characterId, userId, personalityId }),
    });
    if (!response.ok) throw new Error('Failed to get/create conversation');
    return response.json();
  },

  getMessages: async (conversationId: string) => {
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/messages`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch messages');
    return response.json();
  },

  saveMessage: async (conversationId: string, content: string, sender: string) => {
    const response = await fetch(`${API_BASE_URL}/conversations/message`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ conversationId, content, sender }),
    });
    if (!response.ok) throw new Error('Failed to save message');
    return response.json();
  },

  deleteMessage: async (messageId: string) => {
    const response = await fetch(`${API_BASE_URL}/conversations/message/${messageId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to delete message');
    return response.json();
  },

  reset: async (conversationId: string) => {
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/reset`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to reset conversation');
    return response.json();
  },

  updateBackground: async (conversationId: string, backgroundUrl: string) => {
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/background`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ backgroundUrl }),
    });
    if (!response.ok) throw new Error('Failed to update background');
    return response.json();
  },

  updateModel: async (conversationId: string, modelId: string) => {
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/model`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ modelId }),
    });
    if (!response.ok) throw new Error('Failed to update model');
    return response.json();
  },
};

// Chat API (1-on-1 chat)
export const chatApi = {
  send: async (
    messages: any[], 
    conversationId?: string, 
    characterId?: string,
    model?: string 
  ) => {
    const payload: any = {
      messages,
      conversationId,
      characterId,
    };

    if (model) {
      payload.model = model;
      console.log('🤖 Sending request with model:', model);
    } else {
      console.warn('⚠️ No model specified in chat request');
    }

    console.log('📤 Chat API Payload:', JSON.stringify(payload, null, 2));

    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Failed to send message');
    return response.json();
  },
};