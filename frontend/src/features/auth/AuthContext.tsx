import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "@/lib/apiClient";

export type User = {
  id: number;
  email: string;
  username: string;
  full_name?: string | null;
  bio?: string | null;            // Add this
  profile_picture?: string | null; // Add this
};

type AuthContextValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (params: { username: string; password: string }) => Promise<void>;
  register: (params: {
    email: string;
    username: string;
    full_name?: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "habit_tracker_token";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem(TOKEN_KEY)
  );
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(!!token);
  const navigate = useNavigate();

  // Helper to extract error messages from FastAPI
  const getErrorMessage = (err: any) => {
    const detail = err.response?.data?.detail;
    if (Array.isArray(detail)) {
      // Handles FastAPI validation errors (422)
      return `Validation Error: ${detail[0].loc[1]} ${detail[0].msg}`;
    }
    return detail || "An unexpected error occurred";
  };

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    // Fetch user profile using the stored token
    apiClient
      .get<User>("/users/me")
      .then((res) => {
        setUser(res.data);
      })
      .catch((err) => {
        console.error("Failed to fetch user:", getErrorMessage(err));
        setToken(null);
        localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = useCallback(
    async ({ username, password }: { username: string; password: string }) => {
      try {
        // 1. Authenticate and get token
        const res = await apiClient.post<{ access_token: string }>(
          "/auth/login",
          { username, password }
        );

        const accessToken = res.data.access_token;
        
        // 2. Save token
        setToken(accessToken);
        localStorage.setItem(TOKEN_KEY, accessToken);

        // 3. Fetch user data immediately using the new token
        // (Note: apiClient must have an interceptor to use the token from localStorage)
        const meRes = await apiClient.get<User>("/users/me", {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        setUser(meRes.data);
        navigate("/app/dashboard", { replace: true });
      } catch (err: any) {
        const msg = getErrorMessage(err);
        console.error("Login Error:", msg);
        throw new Error(msg); // Throw so the UI can display this message
      }
    },
    [navigate]
  );

  const register = useCallback(
    async (params: {
      email: string;
      username: string;
      full_name?: string;
      password: string;
    }) => {
      try {
        // Backend /auth/register expects RegisterRequest body
        // Ensure params match your updated Python schemas.py
        await apiClient.post("/auth/register", params);
        
        // Auto-login after successful registration
        await login({ username: params.username, password: params.password });
      } catch (err: any) {
        const msg = getErrorMessage(err);
        console.error("Registration Error:", msg);
        throw new Error(msg);
      }
    },
    [login]
  );

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(TOKEN_KEY);
    navigate("/auth/login", { replace: true });
  }, [navigate]);

  const value: AuthContextValue = {
    user,
    token,
    loading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}