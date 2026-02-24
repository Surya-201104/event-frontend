import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { authAPI, eventAPI } from "../api/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [hasManagedEvents, setHasManagedEvents] = useState(false);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userInfo");
    setToken(null);
    setUser(null);
    setHasManagedEvents(false);
  }, []);

  const readUserInfo = () => {
    try {
      return JSON.parse(localStorage.getItem("userInfo") || "{}");
    } catch (error) {
      return {};
    }
  };

  const hydrateFromStorage = () => {
    const storedToken = localStorage.getItem("token");
    const userInfoRaw = localStorage.getItem("userInfo");
    let userInfo = null;

    if (userInfoRaw) {
      try {
        userInfo = JSON.parse(userInfoRaw);
      } catch (error) {
        console.error("Failed to parse stored user info:", error);
      }
    }

    if (storedToken && userInfo) {
      setToken(storedToken);
      setHasManagedEvents(!!userInfo.hasManagedEvents);
      setUser({
        id: userInfo._id,
        name: userInfo.name,
        email: userInfo.email,
        isAdmin: userInfo.isAdmin || false,
        plan: userInfo.plan || "free",
        premiumSince: userInfo.premiumSince || null,
      });
    }
  };

  const refreshEventAdminAccess = useCallback(async () => {
    const tokenInStorage = localStorage.getItem("token");
    const userInfo = readUserInfo();
    const targetUserId = user?.id || userInfo._id;

    if (!tokenInStorage || !targetUserId) {
      setHasManagedEvents(false);
      return false;
    }

    try {
      const response = await eventAPI.getManageableEvents();
      const managed = Array.isArray(response.data) && response.data.length > 0;

      setHasManagedEvents(managed);
      localStorage.setItem(
        "userInfo",
        JSON.stringify({
          ...userInfo,
          hasManagedEvents: managed,
        }),
      );
      return managed;
    } catch (error) {
      if (error?.response?.status === 401) {
        clearSession();
        return false;
      }
      console.error("Failed to refresh event-admin access:", error);
      return false;
    }
  }, [clearSession, user?.id]);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem("token")) return;
    try {
      const response = await authAPI.getMe();
      setUser((prev) => ({
        ...prev,
        id: response.data._id,
        name: response.data.name,
        email: response.data.email,
        isAdmin: response.data.isAdmin || false,
        plan: response.data.plan || "free",
        premiumSince: response.data.premiumSince || null,
      }));

      const storedUser = JSON.parse(localStorage.getItem("userInfo") || "{}");
      localStorage.setItem(
        "userInfo",
        JSON.stringify({
          ...storedUser,
          ...response.data,
          hasManagedEvents:
            typeof storedUser.hasManagedEvents === "boolean"
              ? storedUser.hasManagedEvents
              : false,
          token: localStorage.getItem("token"),
        }),
      );
    } catch (error) {
      if (error?.response?.status === 401) {
        clearSession();
        return;
      }
      console.error("Failed to refresh profile:", error);
    }
  }, [clearSession]);

  useEffect(() => {
    const initialize = async () => {
      hydrateFromStorage();
      if (localStorage.getItem("token")) {
        await refreshEventAdminAccess();
      }
      setLoading(false);
    };

    initialize();
  }, [refreshEventAdminAccess]);

  useEffect(() => {
    if (token && user?.id) {
      refreshEventAdminAccess();
    } else {
      setHasManagedEvents(false);
    }
  }, [token, user?.id, refreshEventAdminAccess]);

  const login = (newToken, userPayload) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
    if (userPayload) {
      localStorage.setItem(
        "userInfo",
        JSON.stringify({
          ...userPayload,
          hasManagedEvents: !!userPayload.hasManagedEvents,
        }),
      );
      setHasManagedEvents(!!userPayload.hasManagedEvents);
      setUser({
        id: userPayload._id,
        name: userPayload.name,
        email: userPayload.email,
        isAdmin: userPayload.isAdmin || false,
        plan: userPayload.plan || "free",
        premiumSince: userPayload.premiumSince || null,
      });
    } else {
      hydrateFromStorage();
    }
  };

  const logout = () => {
    clearSession();
  };

  const updateUserPlan = (updatedUser, newToken) => {
    const current = JSON.parse(localStorage.getItem("userInfo") || "{}");
    const nextUser = {
      ...current,
      ...updatedUser,
      hasManagedEvents:
        typeof current.hasManagedEvents === "boolean"
          ? current.hasManagedEvents
          : false,
      token: newToken || token,
    };
    localStorage.setItem("userInfo", JSON.stringify(nextUser));
    if (newToken) {
      localStorage.setItem("token", newToken);
      setToken(newToken);
    }
    setUser((prev) => ({
      ...prev,
      id: nextUser._id,
      name: nextUser.name,
      email: nextUser.email,
      isAdmin: nextUser.isAdmin || false,
      plan: nextUser.plan || "free",
      premiumSince: nextUser.premiumSince || null,
    }));
  };

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        hasManagedEvents,
        login,
        logout,
        isAuthenticated,
        loading,
        refreshProfile,
        refreshEventAdminAccess,
        updateUserPlan,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
