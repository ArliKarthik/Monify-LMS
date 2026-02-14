import apiClient from "./api.client";

export type ManagerInfo = {
  manager_id: string;
  name: string;
  phone: string;
  role: string;
};

export type QueryMessage = {
  _id?: string;
  user_id: string;
  manager_id: string;
  sender_role: "USER" | "BANK_MANAGER";
  message: string;
  created_at: string;
};

export const QueryService = {
  async getMyManager(): Promise<ManagerInfo> {
    const res = await apiClient.get("/queries/me/manager");
    return res.data;
  },

  async listMyMessages(): Promise<QueryMessage[]> {
    const res = await apiClient.get("/queries/me");
    const msgs = (res.data as any)?.messages;
    return Array.isArray(msgs) ? (msgs as QueryMessage[]) : [];
  },

  async sendMyMessage(message: string) {
    const res = await apiClient.post("/queries/me", { message });
    return res.data;
  },

  async listAssignedUsers(): Promise<Array<{ user_id: string; name: string; phone: string }>> {
    const res = await apiClient.get("/queries");
    const users = (res.data as any)?.users;
    return Array.isArray(users) ? users : [];
  },

  async listMessagesForUser(userId: string): Promise<QueryMessage[]> {
    const res = await apiClient.get(`/queries/${userId}`);
    const msgs = (res.data as any)?.messages;
    return Array.isArray(msgs) ? (msgs as QueryMessage[]) : [];
  },

  async replyToUser(userId: string, message: string) {
    const res = await apiClient.post(`/queries/${userId}`, { message });
    return res.data;
  },
};

