// ============================================================================
// Reservation Store — owns the donor/beneficiary reservation lists
// ============================================================================

import { create } from "zustand";
import { api } from "@/lib/api";
import type { CreateReservationRequest, Reservation } from "@/types";

interface ReservationState {
  mine: Reservation[];
  received: Reservation[];
  isLoading: boolean;
  error: string | null;

  loadMine: () => Promise<void>;
  loadReceived: () => Promise<void>;
  create: (req: CreateReservationRequest) => Promise<Reservation>;
  accept: (id: number) => Promise<Reservation>;
  reject: (id: number) => Promise<Reservation>;
  cancel: (id: number) => Promise<Reservation>;
  confirmPickup: (id: number) => Promise<Reservation>;
  complete: (id: number) => Promise<Reservation>;
  clearError: () => void;
}

function replace(arr: Reservation[], r: Reservation) {
  return arr.map((x) => (x.id === r.id ? r : x));
}

export const useReservationStore = create<ReservationState>((set) => ({
  mine: [],
  received: [],
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  loadMine: async () => {
    set({ isLoading: true, error: null });
    try {
      const mine = await api.myReservations();
      set({ mine, isLoading: false });
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Failed to load" });
    }
  },

  loadReceived: async () => {
    set({ isLoading: true, error: null });
    try {
      const received = await api.receivedReservations();
      set({ received, isLoading: false });
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Failed to load" });
    }
  },

  create: async (req) => {
    set({ isLoading: true, error: null });
    try {
      const created = await api.createReservation(req);
      set((s) => ({ mine: [created, ...s.mine], isLoading: false }));
      return created;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Could not reserve" });
      throw e;
    }
  },

  accept: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const r = await api.acceptReservation(id);
      set((s) => ({ received: replace(s.received, r), isLoading: false }));
      return r;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Accept failed" });
      throw e;
    }
  },

  reject: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const r = await api.rejectReservation(id);
      set((s) => ({ received: replace(s.received, r), isLoading: false }));
      return r;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Reject failed" });
      throw e;
    }
  },

  cancel: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const r = await api.cancelReservation(id);
      set((s) => ({ mine: replace(s.mine, r), isLoading: false }));
      return r;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Cancel failed" });
      throw e;
    }
  },

  confirmPickup: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const r = await api.confirmPickup(id);
      set((s) => ({ mine: replace(s.mine, r), isLoading: false }));
      return r;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Confirm failed" });
      throw e;
    }
  },

  complete: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const r = await api.completeReservation(id);
      set((s) => ({ received: replace(s.received, r), isLoading: false }));
      return r;
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "Complete failed" });
      throw e;
    }
  },
}));
