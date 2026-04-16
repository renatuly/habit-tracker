import { Navigate, Route, Routes } from "react-router-dom";
import { Box } from "@chakra-ui/react";
import { AuthProvider } from "./features/auth/AuthContext";
import { RequireAuth } from "./features/auth/RequireAuth";
import { LoginPage } from "./features/auth/LoginPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { AppLayout } from "./layout/AppLayout";
import { DashboardPage } from "./features/habits/DashboardPage";
import { HabitsListPage } from "./features/habits/HabitsListPage";
import { HabitDetailPage } from "./features/habits/HabitDetailPage";
import { FriendsPage } from "./features/friends/FriendsPage";
import { GroupPage } from "./features/groups/GroupPage";
import { ProfilePage } from "./features/profile/ProfilePage";
import { ChatPage } from "./features/chats/ChatPage";

// Inside your Routes block:
function App() {
  return (
    <AuthProvider>
      <Box minH="100vh" bg="gray.50">
        <Routes>
          <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />

          <Route
            path="/app"
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="habits" element={<HabitsListPage />} />
            <Route path="habits/:habitId" element={<HabitDetailPage />} />
            <Route path="friends" element={<FriendsPage />} />
            <Route path="groups" element={<GroupPage />} />
            <Route path="profile/:userId" element={<ProfilePage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="chats" element={<ChatPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
        </Routes>
      </Box>
    </AuthProvider>
  );
}

export default App;

