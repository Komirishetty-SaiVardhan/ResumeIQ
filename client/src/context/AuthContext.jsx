import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  AUTH_TOKEN_KEY,
  fetchCurrentUser,
  loginUser,
  registerUser,
  updateProfile as updateProfileApi,
} from "../services/api";
import { useTheme } from "./ThemeContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!storedToken) {
      setLoading(false);
      return;
    }

    fetchCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
          setToken(storedToken);
          if (currentUser?.preferences?.theme) {
            setTheme(currentUser.preferences.theme);
          }
        }
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setTheme]);

  const login = useCallback(
    async (credentials) => {
      const data = await loginUser(credentials);
      localStorage.setItem(AUTH_TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      if (data.user?.preferences?.theme) {
        setTheme(data.user.preferences.theme);
      }
      return data.user;
    },
    [setTheme]
  );

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const updateUserProfile = useCallback(
    async (payload) => {
      const updated = await updateProfileApi(payload);
      setUser(updated);
      if (updated?.preferences?.theme) {
        setTheme(updated.preferences.theme);
      }
      return updated;
    },
    [setTheme]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, updateUserProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
