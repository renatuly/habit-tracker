import { apiClient } from "../../lib/apiClient";
import { User } from "../auth/AuthContext";

export interface UserProfile {
  user: User;
  friendship_status: "pending" | "accepted" | "rejected" | null;
  friendship_id: number | null;
  is_own_profile: boolean;
}

export const userService = {
  // 1. Fetch any user's profile data
  getProfile: async (userId: number) => {
    const res = await apiClient.get<UserProfile>(`/users/${userId}/profile`);
    return res.data;
  },

  // 2. Update the CURRENT user's info (Bio, Name, etc.)
  updateProfile: async (payload: { bio?: string; full_name?: string }) => {
    // This matches your FastAPI router: @router.put("/me")
    // We send the 'payload' object so FastAPI can map it to UserUpdate schema
    const res = await apiClient.put<User>(`/users/me`, payload);
    return res.data;
  }
};