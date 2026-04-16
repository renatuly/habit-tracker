import { apiClient } from "@/lib/apiClient";

export interface Group {
    id: number;
    name: string;
    description?: string;
    join_code: string;
    member_count: number;
    created_by: number;
}

export interface GroupMember {
    id: number;
    group_id: number;
    user_id: number;
    username: string;
    is_admin: boolean;
    joined_at: string;
  }

export interface LeaderboardEntry {
  username: string;
  score: number;
}

export interface ActivityFeedItem {
  username: string;
  habit_name: string;
  date: string;
  status: string;
  created_at: string;
}

export const groupService = {
  getMyGroups: async () => {
    const res = await apiClient.get<Group[]>("/groups/");
    return res.data;
  },

  createGroup: async (data: { name: string; description?: string; is_private: boolean }) => {
    const res = await apiClient.post<Group>("/groups/", data);
    return res.data;
  },

  joinGroup: async (groupId: number, joinCode?: string) => {
    const res = await apiClient.post(`/groups/${groupId}/join`, null, {
      params: { join_code: joinCode }
    });
    return res.data;
  },

  joinByCode: async (code: string) => {
    const res = await apiClient.post(`/groups/join/${code}`);
    return res.data;
  },

  getLeaderboard: async (groupId: number) => {
    const res = await apiClient.get<LeaderboardEntry[]>(`/groups/${groupId}/leaderboard`);
    return res.data;
  },

  getFeed: async (groupId: number) => {
    const res = await apiClient.get<ActivityFeedItem[]>(`/groups/${groupId}/feed`);
    return res.data;
  },

  getGroupMembers: async (groupId: number) => {
    const res = await apiClient.get<GroupMember[]>(`/groups/${groupId}/members`);
    return res.data;
  },

  getGroupHabits: async (groupId: number) => {
    // Fetches habits specifically created for this squad
    const res = await apiClient.get<any[]>(`/habits/group/${groupId}`); 
    return res.data;
  }
};