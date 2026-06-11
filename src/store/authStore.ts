// ============================================================================
// Auth Store (Zustand) — single source of truth for the current user
// ============================================================================

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, tokenStorage } from "@/lib/api";
import type { LoginRequest, RegisterRequest, User } from "@/types";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;

  login: (payload: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
  /** Local in-memory update of the current user (no API call). */
  updateProfile: (patch: Partial<Pick<User, "name" | "phone" | "address" | "avatarUrl">>) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isLoading: false,
      error: null,
      isAuthenticated: false,

      clearError: () => set({ error: null }),

      login: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const res = await api.login(payload);
          tokenStorage.set(res.accessToken, res.refreshToken);
          set({ user: res.user, isAuthenticated: true, isLoading: false });
        } catch (e) {
          set({
            isLoading: false,
            error: e instanceof Error ? e.message : "Login failed",
          });
          throw e;
        }
      },

      register: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const res = await api.register(payload);
          tokenStorage.set(res.accessToken, res.refreshToken);
          set({ user: res.user, isAuthenticated: true, isLoading: false });
        } catch (e) {
          set({
            isLoading: false,
            error: e instanceof Error ? e.message : "Registration failed",
          });
          throw e;
        }
      },

      logout: () => {
        tokenStorage.clear();
        set({ user: null, isAuthenticated: false, error: null });
      },

      fetchMe: async () => {
        if (!tokenStorage.getAccess()) return;
        try {
          const user = await api.me();
          set({ user, isAuthenticated: true });
        } catch {
          tokenStorage.clear();
          set({ user: null, isAuthenticated: false });
        }
      },

      updateProfile: (patch) => {
        set((s) => (s.user ? { user: { ...s.user, ...patch } } : s));
      },
    }),
    {
      name: "foodshare-auth",
      // Persist only the user; tokens live in localStorage via tokenStorage.
      partialize: (state) => ({ user: state.user }),
    }
  )
);
