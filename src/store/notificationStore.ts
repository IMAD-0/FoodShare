// ============================================================================
// Notification Store — owns the user's notification list & unread count
// ============================================================================

import { create } from "zustand";
import { api } from "@/lib/api";
import type { Notification } from "@/types";

interface NotificationState {
  items: Notification[];
  unreadCount: number;
  isLoading: boolean;

  load: () => Promise<void>;
  refreshUnread: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  /** Used by the WebSocket hook / mock push to inject a fresh notification. */
  push: (n: Notification) => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  unreadCount: 0,
  isLoading: false,

  load: async () => {
    set({ isLoading: true });
    try {
      const items = await api.listNotifications();
      set({
        items,
        unreadCount: items.filter((n) => !n.isRead).length,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  refreshUnread: async () => {
    try {
      const unreadCount = await api.unreadCount();
      set({ unreadCount });
    } catch {
      /* ignore */
    }
  },

  markAsRead: async (id) => {
    try {
      const updated = await api.markAsRead(id);
      set((s) => ({
        items: s.items.map((n) => (n.id === updated.id ? updated : n)),
        unreadCount: Math.max(0, s.unreadCount - (updated.isRead ? 1 : 0)),
      }));
    } catch {
      /* ignore */
    }
  },

  markAllAsRead: async () => {
    try {
      await api.markAllAsRead();
      set((s) => ({
        items: s.items.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    } catch {
      /* ignore */
    }
  },

  push: (n) => {
    set((s) => ({
      items: [n, ...s.items],
      unreadCount: s.unreadCount + 1,
    }));
  },
}));
