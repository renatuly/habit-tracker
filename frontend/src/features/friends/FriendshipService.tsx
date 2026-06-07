import { apiClient } from "../../lib/apiClient";

type User = {
  id: number;
  email: string;
  username: string;
  full_name?: string | null;
  bio?: string | null;
  profile_picture?: string | null;
};

export interface Friendship {
  id: number;
  user_id: number;
  friend_id: number;
  status: "pending" | "accepted" | "rejected";
  user: User;
  friend: User;
}

export const friendshipService = {
  // Existing methods...
  searchUsers: async (username: string) => {
    const res = await apiClient.get<User[]>("/friendships/search", {
      params: { username },
    });
    return res.data;
  },

  getFriends: async () => {
    const res = await apiClient.get<User[]>("/friendships/friends");
    return res.data;
  },

  getIncomingRequests: async () => {
    const res = await apiClient.get<Friendship[]>("/friendships/requests");
    return res.data;
  },

  updateStatus: async (friendshipId: number, status: "accepted" | "rejected") => {
    const res = await apiClient.put(`/friendships/requests/${friendshipId}`, { status });
    return res.data;
  },

  sendRequest: async (friendId: number) => {
    const res = await apiClient.post<Friendship>("/friendships/requests", { friend_id: friendId });
    return res.data;
  },

  // NEW METHOD: Matches your chat/router.py exactly
  startConversation: async (targetUserId: number) => {
    // This hits: POST http://localhost:8000/chat/conversations/{id}
    const res = await apiClient.post(`/chat/conversations/${targetUserId}`);
    return res.data;
  }
};