export interface Character {
  id: string;
  name: string;
  title: string;
  description: string;
  personality: string;
  scenario: string;
  welcomeText: string;
  imageUrl: string;
  lastMessageDate?: string;
  createdBy?: string;
}

export interface Message {
  id: string;
  content: string;
  sender: "user" | "character";
  timestamp: Date;
}

export interface Personality {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  createdAt: Date;
}
