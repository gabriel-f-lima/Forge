export interface AgentMessage {
  id: number | string;
  role: "user" | "assistant";
  content: string;
}

export interface AgentConversationItem {
  id: string;
  title: string;
  updated_at: string;
}
