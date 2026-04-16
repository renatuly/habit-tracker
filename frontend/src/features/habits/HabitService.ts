// src/features/habits/HabitService.ts
import { apiClient } from "@/lib/apiClient";

export interface Habit {
  id: number;
  name: string;
  description?: string;
  frequency: string;
  target_days?: number;
  color?: string;
  icon?: string;
  is_active: boolean;
}

export interface HabitLog {
  id: number;
  habit_id: number;
  date: string;
  status: 'done' | 'failed';
  notes?: string;
}

export const habitService = {
  getMyHabits: async () => {
    const res = await apiClient.get<Habit[]>("/habits/");
    return res.data;
  },

  createHabit: async (data: { 
    name: string; 
    frequency: string; 
    description?: string;
    target_days?: number;
    color?: string; // Optional: include these if your UI allows picking them
    icon?: string;
  }) => {
    const res = await apiClient.post<Habit>("/habits/", data);
    return res.data;
  },

  /**
   * UPDATED: We use the new log endpoint instead of the deleted /completions
   */
  completeHabit: async (habitId: number) => {
    const today = new Date().toISOString().split('T')[0]; 
    // We redirect this to the robust logHabitDay logic
    return habitService.logHabitDay(habitId, {
      date: today,
      status: 'done'
    });
  },

  getHabitHistory: async (habitId: number, month: number, year: number) => {
    const res = await apiClient.get<HabitLog[]>(`/habits/${habitId}/history`, {
      params: { month, year }
    });
    return res.data;
  },

  /**
   * Matches Backend: POST /habits/{habit_id}/log
   */
  logHabitDay: async (habitId: number, data: { date: string; status: 'done' | 'failed'; notes?: string }) => {
    const res = await apiClient.post<HabitLog>(`/habits/${habitId}/log`, data);
    return res.data;
  }
};