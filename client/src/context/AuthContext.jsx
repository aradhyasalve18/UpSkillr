import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../services/api";
import { resetSocket } from "../services/socket";
import { TOKEN_KEY } from "../constants";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  // Verify any persisted JWT on first load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return undefined;
    let active = true;
    authApi
      .me()
      .then((res) => active && setUser(res.data?.user || null))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        if (active) setUser(null);
      })
      .finally(() => active && setAuthLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // The Axios interceptor fires this when the API answers 401.
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      resetSocket();
    };
    window.addEventListener("upskillr:unauthorized", onUnauthorized);
    return () => window.removeEventListener("upskillr:unauthorized", onUnauthorized);
  }, []);

  const startSession = (res) => {
    const { token, user: u } = res.data || {};
    if (token) localStorage.setItem(TOKEN_KEY, token);
    resetSocket(); // reconnect with the new identity
    setUser(u || null);
    return u;
  };

  const login = useCallback(async (email, password) => startSession(await authApi.login({ email, password })), []);
  const register = useCallback(async (body) => startSession(await authApi.register(body)), []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    resetSocket();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (body) => {
    const res = await authApi.updateProfile(body);
    setUser(res.user);
    return res.user;
  }, []);

  const value = useMemo(
    () => ({ user, authLoading, login, register, logout, updateProfile }),
    [user, authLoading, login, register, logout, updateProfile]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
