// ============================================================================
// Surplus Store — single source of truth for the donor's surplus
// ============================================================================

import { create } from "zustand";
import { api } from "@/lib/api";
import type { Surplus, SurplusRequest } from "@/types";

interface SurplusState {
  mine: Surplus[];
  recent: Surplus[];
  categories: { id: number; name: string; icon?: string }[];
  isLoading: boolean;
  error: string | null;

  loadMine: () => Promise<void>;
  loadRecent: () => Promise<void>;
  loadCategories: () => Promise<void>;
  create: (req: SurplusRequest) => Promise<Surplus>;
  update: (id: number, req: SurplusRequest) => Promise<Surplus>;
  publish: (id: number) => Promise<Surplus>;
  remove: (id: number) => Promise<void>;
  clearError: () => void;
}

export const useSurplusStore = create<SurplusState>((set) => ({
  mine: [],
  recent: [],
  categories: [],
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  loadMine: async () => {
    set({ isLoading: true, error: null });
    try {
      const mine = await api.mySurplus();
      set({ mine, isLoading: false });
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Failed to load" });
    }
  },

  loadRecent: async () => {
    try {
      const recent = await api.recentSurplus();
      set({ recent });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Failed to load" });
    }
  },

  loadCategories: async () => {
    try {
      const categories = await api.categories();
      set({ categories });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Failed to load categories" });
    }
  },

  create: async (req) => {
    set({ isLoading: true, error: null });
    try {
      const created = await api.createSurplus(req);
      set((s) => ({ mine: [created, ...s.mine], isLoading: false }));
      return created;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Create failed" });
      throw e;
    }
  },

  update: async (id, req) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await api.updateSurplus(id, req);
      set((s) => ({
        mine: s.mine.map((m) => (m.id === id ? updated : m)),
        isLoading: false,
      }));
      return updated;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Update failed" });
      throw e;
    }
  },

  publish: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await api.publishSurplus(id);
      set((s) => ({
        mine: s.mine.map((m) => (m.id === id ? updated : m)),
        isLoading: false,
      }));
      return updated;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Publish failed" });
      throw e;
    }
  },

  remove: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await api.deleteSurplus(id);
      set((s) => ({ mine: s.mine.filter((m) => m.id !== id), isLoading: false }));
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Delete failed" });
      throw e;
    }
  },
}));
