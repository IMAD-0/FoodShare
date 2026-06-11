// ============================================================================
// FoodShare - API Client
// The only place in the frontend that knows how to talk to the backend.
//
//  USE_MOCK = true  → in-memory mock (no backend needed, perfect for UI work)
//  USE_MOCK = false → real HTTP calls to the Spring Boot API
//                     (in dev: Vite proxies /api/* → http://localhost:8080)
// ============================================================================

import type {
  AuthResponse,
  Category,
  CreateReservationRequest,
  LoginRequest,
  RecipesRequest,
  RecipesResponse,
  RegisterRequest,
  Reservation,
  ShelfLifeEstimate,
  ShelfLifeRequest,
  Surplus,
  SurplusRequest,
  UploadResponse,
  User,
} from "@/types";
import type { SurplusSearchParams } from "@/types";

export const USE_MOCK = false;

/**
 * Haversine distance in km between two WGS84 coordinates.
 * Mirrors the SQL formula used by the backend's `searchNearby` query,
 * so the mock and the real backend return the same set of items.
 */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth radius in km
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";

const ACCESS_TOKEN_KEY = "foodshare_access_token";
const REFRESH_TOKEN_KEY = "foodshare_refresh_token";

// ---------------------------------------------------------------------------
// Token storage helpers
// ---------------------------------------------------------------------------
export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  set: (access: string, refresh: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

// ---------------------------------------------------------------------------
// Low-level fetch wrappers
// ---------------------------------------------------------------------------

/** JSON request — sets Authorization + Content-Type automatically. */
async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  const token = tokenStorage.getAccess();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });

  if (res.status === 204) return undefined as T;

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (json && (json.message || json.error)) ||
      `Request failed with status ${res.status}`;
    const err = new Error(message) as Error & { status?: number; payload?: unknown };
    err.status = res.status;
    err.payload = json;
    throw err;
  }
  return json as T;
}

/**
 * Multipart request for file uploads.
 * DO NOT set Content-Type manually — the browser needs to set the
 * `multipart/form-data; boundary=…` header itself.
 */
async function httpUpload<T>(path: string, formData: FormData): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStorage.getAccess();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: formData,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (json && json.message) || `Upload failed (${res.status})`;
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return json as T;
}

/** Extract the `data` field from a standard ApiResponse envelope. */
async function unwrap<T>(p: Promise<{ data: T }>): Promise<T> {
  const r = await p;
  return r.data;
}

// ===========================================================================
//                            MOCK BACKEND
//   In-memory implementation that mirrors the REST contract. Used while
//   the Spring Boot service is not yet connected (USE_MOCK = true).
//   Persistence is in localStorage so the UI keeps state across reloads.
// ===========================================================================

const MOCK_USERS_KEY = "foodshare_mock_users";
const MOCK_SURPLUS_KEY = "foodshare_mock_surplus";
const MOCK_RESERVATIONS_KEY = "foodshare_mock_reservations";
const MOCK_REPORTS_KEY = "foodshare_mock_reports";
const MOCK_NOTIFICATIONS_KEY = "foodshare_mock_notifications";
const MOCK_PHOTOS_KEY = "foodshare_mock_photos";

interface MockUserRecord extends User {
  passwordHash: string;
}

interface MockSurplus extends Surplus {
  // Already has all the public Surplus fields — surplus *is* the record.
}

function loadMockUsers(): MockUserRecord[] {
  const raw = localStorage.getItem(MOCK_USERS_KEY);
  if (!raw) {
    const seed: MockUserRecord[] = [
      {
        id: 1,
        name: "Demo User",
        email: "demo@foodshare.com",
        passwordHash: "demo1234",
        phone: "+212600000000",
        address: "Casablanca, Morocco",
        latitude: 33.5731,
        longitude: -7.5898,
        trustScore: 4.8,
        isActive: true,
        role: "USER",
        createdAt: new Date().toISOString(),
      },
      {
        id: 2,
        name: "Admin",
        email: "admin@foodshare.com",
        passwordHash: "admin1234",
        trustScore: 5.0,
        isActive: true,
        role: "ADMIN",
        createdAt: new Date().toISOString(),
      },
      {
        id: 3,
        name: "Sara Bennani",
        email: "sara@example.com",
        passwordHash: "demo1234",
        trustScore: 4.5,
        isActive: true,
        role: "USER",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
      },
    ];
    localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(seed));
    return seed;
  }
  return JSON.parse(raw);
}

function saveMockUsers(users: MockUserRecord[]) {
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
}

function publicUser(u: MockUserRecord): User {
  const { passwordHash, ...rest } = u;
  return rest;
}

function makeToken(userId: number) {
  return `mock.${userId}.${Date.now()}`;
}

function delay(ms = 350) {
  return new Promise((r) => setTimeout(r, ms));
}

function prettyHours(h: number): string {
  if (h < 24) return `About ${h} hour${h === 1 ? "" : "s"}`;
  const d = Math.floor(h / 24);
  const rem = h % 24;
  if (rem === 0) return `About ${d} day${d === 1 ? "" : "s"}`;
  return `About ${d} day${d === 1 ? "" : "s"} and ${rem}h`;
}

const SEED_CATEGORIES: Category[] = [
  { id: 1, name: "Bakery",    icon: "wheat",    description: "Bread, pastries, baked goods" },
  { id: 2, name: "Produce",   icon: "apple",    description: "Fresh fruits and vegetables" },
  { id: 3, name: "Prepared",  icon: "utensils", description: "Cooked meals, ready to eat" },
  { id: 4, name: "Dairy",     icon: "milk",     description: "Milk, cheese, yogurt" },
  { id: 5, name: "Pantry",    icon: "jar",      description: "Canned, dried, non-perishable" },
  { id: 6, name: "Beverages", icon: "cup",      description: "Water, juice, soft drinks" },
];

function loadMockSurplus(): MockSurplus[] {
  const raw = localStorage.getItem(MOCK_SURPLUS_KEY);
  if (!raw) {
    const demo: MockSurplus[] = [
      {
        id: 1,
        title: "Sourdough bread loaves",
        description: "20 fresh loaves from this morning. Still warm!",
        photoUrl: undefined,
        quantity: "20 loaves",
        conservationDuration: "2 days",
        expirationDateTime: new Date(Date.now() + 1000 * 60 * 60 * 36).toISOString(),
        pickupAddress: "Bd Mohammed V, Casablanca",
        latitude: 33.5731,
        longitude: -7.5898,
        instructions: "Ring the bell, ask for Karim.",
        status: "AVAILABLE",
        categoryId: 1,
        categoryName: "Bakery",
        categoryIcon: "wheat",
        donor: { id: 1, name: "Demo User", trustScore: 4.8 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 2,
        title: "Mixed vegetables basket",
        description: "5 kg of fresh tomatoes, peppers and zucchini from a local farm.",
        quantity: "5 kg",
        conservationDuration: "5 days",
        expirationDateTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4).toISOString(),
        pickupAddress: "Marché Central, Casablanca",
        latitude: 33.5975,
        longitude: -7.6322,
        status: "AVAILABLE",
        categoryId: 2,
        categoryName: "Produce",
        categoryIcon: "apple",
        donor: { id: 1, name: "Demo User", trustScore: 4.8 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 3,
        title: "Cooked couscous (12 portions)",
        description: "Leftover from a family event. Bring your own container.",
        quantity: "12 portions",
        expirationDateTime: new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString(),
        pickupAddress: "Hay Riad, Rabat",
        latitude: 33.9716,
        longitude: -6.8498,
        status: "AVAILABLE",
        categoryId: 3,
        categoryName: "Prepared",
        categoryIcon: "utensils",
        donor: { id: 1, name: "Demo User", trustScore: 4.8 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    localStorage.setItem(MOCK_SURPLUS_KEY, JSON.stringify(demo));
    return demo;
  }
  return JSON.parse(raw);
}

function saveMockSurplus(items: MockSurplus[]) {
  localStorage.setItem(MOCK_SURPLUS_KEY, JSON.stringify(items));
}

function nextId<T extends { id: number }>(items: T[]): number {
  return items.length === 0 ? 1 : Math.max(...items.map((i) => i.id)) + 1;
}

// ---------------- Mock reservations ----------------

function loadMockReservations(): Reservation[] {
  const raw = localStorage.getItem(MOCK_RESERVATIONS_KEY);
  if (raw) return JSON.parse(raw) as Reservation[];
  // Seed with one example so the UI is non-empty on first run
  const seed: Reservation[] = [
    {
      id: 1,
      status: "PENDING",
      message: "Hi! I can pick it up at 6pm. Is that OK?",
      surplus: {
        id: 2,
        title: "Mixed vegetables basket",
        photoUrl: undefined,
        quantity: "5 kg",
        status: "RESERVED",
        categoryId: 2,
        categoryName: "Produce",
        pickupAddress: "Marché Central, Casablanca",
        expirationDateTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4).toISOString(),
      },
      beneficiary: { id: 1, name: "Demo User", trustScore: 4.8 },
      donor:      { id: 1, name: "Demo User", trustScore: 4.8 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  localStorage.setItem(MOCK_RESERVATIONS_KEY, JSON.stringify(seed));
  return seed;
}

function saveMockReservations(items: Reservation[]) {
  localStorage.setItem(MOCK_RESERVATIONS_KEY, JSON.stringify(items));
}

function getCurrentUserId(): number {
  const token = tokenStorage.getAccess();
  if (!token) return 0;
  return Number(token.split(".")[1]);
}

function getCurrentUserRole(): "USER" | "ADMIN" {
  const token = tokenStorage.getAccess();
  if (!token) return "USER";
  const users = loadMockUsers();
  const u = users.find((x) => x.id === Number(token.split(".")[1]));
  return u?.role ?? "USER";
}

function requireAdmin() {
  if (getCurrentUserRole() !== "ADMIN") {
    throw Object.assign(new Error("Admin access required"), { status: 403 });
  }
}

// ---------- Mock reports ----------

// ---------- Mock notifications ----------

function loadMockNotifications(): import("@/types").Notification[] {
  const raw = localStorage.getItem(MOCK_NOTIFICATIONS_KEY);
  if (raw) return JSON.parse(raw) as import("@/types").Notification[];
  // Seed: the demo user has one welcome notification
  const seed: import("@/types").Notification[] = [
    {
      id: 1,
      type: "SYSTEM",
      title: "Welcome to FoodShare!",
      message: "Start by sharing some surplus or browsing what's nearby.",
      link: "/discover",
      isRead: false,
      createdAt: new Date().toISOString(),
    },
  ];
  localStorage.setItem(MOCK_NOTIFICATIONS_KEY, JSON.stringify(seed));
  return seed;
}

function saveMockNotifications(items: import("@/types").Notification[]) {
  localStorage.setItem(MOCK_NOTIFICATIONS_KEY, JSON.stringify(items));
}

function loadMockReports(): import("@/types").Report[] {
  const raw = localStorage.getItem(MOCK_REPORTS_KEY);
  if (raw) return JSON.parse(raw) as import("@/types").Report[];
  const seed: import("@/types").Report[] = [
    {
      id: 1,
      reporter: { id: 3, name: "Sara Bennani", email: "sara@example.com" },
      surplusId: 1,
      surplusTitle: "Sourdough bread loaves",
      reason: "Misleading information",
      description: "The photo doesn't match the actual food. The bread looks stale.",
      status: "OPEN",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    },
    {
      id: 2,
      reporter: { id: 1, name: "Demo User", email: "demo@foodshare.com" },
      surplusId: 2,
      surplusTitle: "Mixed vegetables basket",
      reason: "Spam or duplicate",
      description: "This post is duplicated 3 times in the same hour.",
      status: "REVIEWED",
      resolvedByName: "Admin",
      resolvedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    },
  ];
  localStorage.setItem(MOCK_REPORTS_KEY, JSON.stringify(seed));
  return seed;
}

function saveMockReports(items: import("@/types").Report[]) {
  localStorage.setItem(MOCK_REPORTS_KEY, JSON.stringify(items));
}

const mockApi = {
  // ---- Auth ----
  async register(payload: RegisterRequest): Promise<AuthResponse> {
    await delay();
    const users = loadMockUsers();
    if (users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) {
      throw Object.assign(new Error("An account with this email already exists"), { status: 409 });
    }
    const newUser: MockUserRecord = {
      id: nextId(users),
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      address: payload.address,
      passwordHash: payload.password,
      trustScore: 5.0,
      isActive: true,
      role: "USER",
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveMockUsers(users);
    return { accessToken: makeToken(newUser.id), refreshToken: makeToken(newUser.id), tokenType: "Bearer", expiresIn: 3600, user: publicUser(newUser) };
  },

  async login(payload: LoginRequest): Promise<AuthResponse> {
    await delay();
    const users = loadMockUsers();
    const user = users.find(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase() && u.passwordHash === payload.password
    );
    if (!user) throw Object.assign(new Error("Invalid email or password"), { status: 401 });
    return { accessToken: makeToken(user.id), refreshToken: makeToken(user.id), tokenType: "Bearer", expiresIn: 3600, user: publicUser(user) };
  },

  async me(): Promise<User> {
    await delay(120);
    const token = tokenStorage.getAccess();
    if (!token) throw Object.assign(new Error("Not authenticated"), { status: 401 });
    const userId = Number(token.split(".")[1]);
    const user = loadMockUsers().find((u) => u.id === userId);
    if (!user) throw Object.assign(new Error("User not found"), { status: 404 });
    return publicUser(user);
  },


  // ---- Categories ----
  async listCategories(): Promise<Category[]> {
    await delay(120);
    return SEED_CATEGORIES;
  },

  // ---- Surplus ----
  async listSurplus(params: SurplusSearchParams = {}): Promise<Surplus[]> {
    await delay();
    let items = loadMockSurplus().filter((s) => s.status === "AVAILABLE");

    if (params.categoryId) {
      items = items.filter((s) => s.categoryId === params.categoryId);
    }
    if (params.q && params.q.trim()) {
      const needle = params.q.toLowerCase().trim();
      items = items.filter(
        (s) =>
          s.title.toLowerCase().includes(needle) ||
          (s.description ?? "").toLowerCase().includes(needle)
      );
    }
    if (params.expiresWithin && params.expiresWithin > 0) {
      const cutoff = Date.now() + params.expiresWithin * 3600 * 1000;
      items = items.filter((s) => new Date(s.expirationDateTime).getTime() <= cutoff);
    }
    if (params.lat != null && params.lng != null && params.radius && params.radius > 0) {
      items = items
        .map((s) => ({ s, d: haversineKm(params.lat!, params.lng!, s.latitude, s.longitude) }))
        .filter((x) => x.d <= params.radius!)
        .sort((a, b) => a.d - b.d)
        .map((x) => x.s);
    }
    return items;
  },

  async recentSurplus(): Promise<Surplus[]> {
    await delay(150);
    return loadMockSurplus()
      .filter((s) => s.status === "AVAILABLE")
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 6);
  },

  async mySurplus(userId: number): Promise<Surplus[]> {
    await delay();
    return loadMockSurplus()
      .filter((s) => s.donor.id === userId)
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  },

  async getSurplus(id: number): Promise<Surplus> {
    await delay(150);
    const found = loadMockSurplus().find((s) => s.id === id);
    if (!found) throw Object.assign(new Error("Surplus not found"), { status: 404 });
    return found;
  },

  async createSurplus(userId: number, req: SurplusRequest): Promise<Surplus> {
    await delay();
    const user = loadMockUsers().find((u) => u.id === userId);
    if (!user) throw Object.assign(new Error("User not found"), { status: 401 });
    const category = SEED_CATEGORIES.find((c) => c.id === req.categoryId);
    if (!category) throw Object.assign(new Error("Unknown category"), { status: 400 });

    const all = loadMockSurplus();
    const created: MockSurplus = {
      id: nextId(all),
      title: req.title,
      description: req.description,
      photoUrl: req.photoUrl,
      quantity: req.quantity,
      conservationDuration: req.conservationDuration,
      expirationDateTime: req.expirationDateTime,
      pickupAddress: req.pickupAddress,
      latitude: req.latitude,
      longitude: req.longitude,
      instructions: req.instructions,
      status: req.publish ? "AVAILABLE" : "DRAFT",
      categoryId: category.id,
      categoryName: category.name,
      categoryIcon: category.icon,
      donor: { id: user.id, name: user.name, trustScore: user.trustScore },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    all.push(created);
    saveMockSurplus(all);
    return created;
  },

  async updateSurplus(userId: number, id: number, req: SurplusRequest): Promise<Surplus> {
    await delay();
    const all = loadMockSurplus();
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) throw Object.assign(new Error("Surplus not found"), { status: 404 });
    if (all[idx].donor.id !== userId) throw Object.assign(new Error("Not the owner"), { status: 403 });
    if (["PICKED_UP", "EXPIRED", "CANCELLED"].includes(all[idx].status)) {
      throw Object.assign(new Error(`Surplus in status ${all[idx].status} cannot be edited`), { status: 409 });
    }
    const category = SEED_CATEGORIES.find((c) => c.id === req.categoryId)!;
    all[idx] = {
      ...all[idx],
      title: req.title,
      description: req.description,
      photoUrl: req.photoUrl,
      quantity: req.quantity,
      conservationDuration: req.conservationDuration,
      expirationDateTime: req.expirationDateTime,
      pickupAddress: req.pickupAddress,
      latitude: req.latitude,
      longitude: req.longitude,
      instructions: req.instructions,
      categoryId: category.id,
      categoryName: category.name,
      categoryIcon: category.icon,
      updatedAt: new Date().toISOString(),
    };
    saveMockSurplus(all);
    return all[idx];
  },

  async publishSurplus(userId: number, id: number): Promise<Surplus> {
    await delay();
    const all = loadMockSurplus();
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) throw Object.assign(new Error("Surplus not found"), { status: 404 });
    if (all[idx].donor.id !== userId) throw Object.assign(new Error("Not the owner"), { status: 403 });
    if (all[idx].status !== "DRAFT") throw Object.assign(new Error("Only DRAFT surplus can be published"), { status: 409 });
    all[idx] = { ...all[idx], status: "AVAILABLE", updatedAt: new Date().toISOString() };
    saveMockSurplus(all);
    return all[idx];
  },

  async deleteSurplus(userId: number, id: number): Promise<void> {
    await delay();
    const all = loadMockSurplus();
    const found = all.find((s) => s.id === id);
    if (!found) throw Object.assign(new Error("Surplus not found"), { status: 404 });
    if (found.donor.id !== userId) throw Object.assign(new Error("Not the owner"), { status: 403 });
    saveMockSurplus(all.filter((s) => s.id !== id));
  },

  // ---- Reservations ----
  async createReservation(userId: number, payload: CreateReservationRequest): Promise<Reservation> {
    await delay();
    const allSurplus = loadMockSurplus();
    const surplus = allSurplus.find((s) => s.id === payload.surplusId);
    if (!surplus) throw Object.assign(new Error("Surplus not found"), { status: 404 });
    if (surplus.donor.id === userId) throw Object.assign(new Error("You cannot reserve your own surplus"), { status: 409 });
    if (surplus.status !== "AVAILABLE") throw Object.assign(new Error("Surplus is not available"), { status: 409 });

    const active = loadMockReservations().filter(
      (r) => r.surplus.id === surplus.id && ["PENDING", "ACCEPTED", "WAITING_PICKUP"].includes(r.status)
    );
    if (active.length > 0) throw Object.assign(new Error("This surplus already has an active reservation"), { status: 409 });

    const user = loadMockUsers().find((u) => u.id === userId)!;
    const created: Reservation = {
      id: nextId(loadMockReservations()),
      status: "PENDING",
      message: payload.message,
      surplus: { ...surplus, status: "RESERVED" },
      beneficiary: { id: user.id, name: user.name, trustScore: user.trustScore },
      donor: surplus.donor,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    // Lock the surplus
    const idx = allSurplus.findIndex((s) => s.id === surplus.id);
    allSurplus[idx] = { ...allSurplus[idx], status: "RESERVED" };
    saveMockSurplus(allSurplus);
    // Save reservation
    const reservations = loadMockReservations();
    reservations.push(created);
    saveMockReservations(reservations);
    return created;
  },

  async myReservations(userId: number): Promise<Reservation[]> {
    await delay();
    return loadMockReservations()
      .filter((r) => r.beneficiary.id === userId)
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  },

  async receivedReservations(userId: number): Promise<Reservation[]> {
    await delay();
    return loadMockReservations()
      .filter((r) => r.donor.id === userId)
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  },

  async transitionReservation(userId: number, id: number, action: "accept" | "reject" | "cancel" | "confirm" | "complete"): Promise<Reservation> {
    await delay();
    const reservations = loadMockReservations();
    const idx = reservations.findIndex((r) => r.id === id);
    if (idx === -1) throw Object.assign(new Error("Reservation not found"), { status: 404 });
    const r = reservations[idx];

    const isBeneficiary = r.beneficiary.id === userId;
    const isDonor = r.donor.id === userId;

    if (action === "accept" || action === "reject" || action === "complete") {
      if (!isDonor) throw Object.assign(new Error("Only the donor can do this"), { status: 403 });
    } else if (action === "cancel" || action === "confirm") {
      if (!isBeneficiary) throw Object.assign(new Error("Only the beneficiary can do this"), { status: 403 });
    }

    const transitions: Record<typeof action, { from: string[]; to: string }> = {
      accept:   { from: ["PENDING"], to: "ACCEPTED" },
      reject:   { from: ["PENDING"], to: "REJECTED" },
      cancel:   { from: ["PENDING", "ACCEPTED"], to: "CANCELLED" },
      confirm:  { from: ["ACCEPTED"], to: "WAITING_PICKUP" },
      complete: { from: ["ACCEPTED", "WAITING_PICKUP"], to: "COMPLETED" },
    };
    const t = transitions[action];
    if (!t.from.includes(r.status)) {
      throw Object.assign(new Error(`Cannot ${action} a reservation in status ${r.status}`), { status: 409 });
    }

    const updated: Reservation = { ...r, status: t.to as Reservation["status"], updatedAt: new Date().toISOString() };
    if (action === "confirm") updated.pickupConfirmedAt = new Date().toISOString();
    if (action === "complete") updated.completedAt = new Date().toISOString();
    reservations[idx] = updated;
    saveMockReservations(reservations);

    // Reflect status into the surplus
    const allSurplus = loadMockSurplus();
    const sIdx = allSurplus.findIndex((s) => s.id === r.surplus.id);
    if (sIdx !== -1) {
      let newStatus = allSurplus[sIdx].status;
      if (action === "accept") newStatus = "RESERVED";
      else if (action === "confirm") newStatus = "WAITING_PICKUP";
      else if (action === "complete") newStatus = "PICKED_UP";
      else if (action === "cancel" || action === "reject") newStatus = "AVAILABLE";
      allSurplus[sIdx] = { ...allSurplus[sIdx], status: newStatus };
      saveMockSurplus(allSurplus);
      updated.surplus = { ...updated.surplus, status: newStatus };
    }
    return updated;
  },

  // ---- Reports (UC-19) ----
  async createReport(userId: number, req: import("@/types").CreateReportRequest): Promise<import("@/types").Report> {
    await delay();
    const user = loadMockUsers().find((u) => u.id === userId);
    if (!user) throw Object.assign(new Error("User not found"), { status: 401 });
    const surplus = req.surplusId
      ? loadMockSurplus().find((s) => s.id === req.surplusId)
      : null;
    const reports = loadMockReports();
    const created: import("@/types").Report = {
      id: nextId(reports),
      reporter: { id: user.id, name: user.name, email: user.email },
      surplusId: surplus?.id,
      surplusTitle: surplus?.title,
      reason: req.reason,
      description: req.description,
      status: "OPEN",
      createdAt: new Date().toISOString(),
    };
    reports.push(created);
    saveMockReports(reports);
    return created;
  },

  // ---- Admin (UC-25..29) ----
  async adminListUsers(q: string, role: string): Promise<import("@/types").UserAdmin[]> {
    await delay();
    requireAdmin();
    const needle = q.trim().toLowerCase();
    return loadMockUsers()
      .filter((u) =>
        !needle ||
        u.name.toLowerCase().includes(needle) ||
        u.email.toLowerCase().includes(needle)
      )
      .filter((u) => !role || u.role === (role as "USER" | "ADMIN"))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        avatarUrl: u.avatarUrl,
        isActive: u.isActive,
        role: u.role,
        trustScore: u.trustScore,
        createdAt: u.createdAt,
      }));
  },

  async adminToggleUserStatus(userId: number): Promise<import("@/types").UserAdmin> {
    await delay();
    requireAdmin();
    const users = loadMockUsers();
    const u = users.find((x) => x.id === userId);
    if (!u) throw Object.assign(new Error("User not found"), { status: 404 });
    if (u.id === getCurrentUserId()) {
      throw Object.assign(new Error("You cannot change your own status"), { status: 409 });
    }
    u.isActive = !u.isActive;
    saveMockUsers(users);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      avatarUrl: u.avatarUrl,
      isActive: u.isActive,
      role: u.role,
      trustScore: u.trustScore,
      createdAt: u.createdAt,
    };
  },

  async adminGetStats(): Promise<import("@/types").PlatformStats> {
    await delay();
    requireAdmin();
    const users = loadMockUsers();
    const surplus = loadMockSurplus();
    const reservations = loadMockReservations();
    const reports = loadMockReports();

    const surplusByStatus: Record<string, number> = {};
    for (const s of surplus) surplusByStatus[s.status] = (surplusByStatus[s.status] ?? 0) + 1;
    const reservationsByStatus: Record<string, number> = {};
    for (const r of reservations) reservationsByStatus[r.status] = (reservationsByStatus[r.status] ?? 0) + 1;

    return {
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.isActive).length,
      adminUsers: users.filter((u) => u.role === "ADMIN").length,
      surplusByStatus,
      reservationsByStatus,
      totalSurplus: surplus.length,
      totalReservations: reservations.length,
      completedTransactions: reservations.filter((r) => r.status === "COMPLETED").length,
      openReports: reports.filter((r) => r.status === "OPEN").length,
      generatedAt: new Date().toISOString(),
    };
  },

  async adminListReports(): Promise<import("@/types").Report[]> {
    await delay();
    requireAdmin();
    return loadMockReports().sort(
      (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)
    );
  },

  async adminUpdateReportStatus(reportId: number, status: "OPEN" | "REVIEWED" | "RESOLVED"): Promise<import("@/types").Report> {
    await delay();
    requireAdmin();
    const reports = loadMockReports();
    const idx = reports.findIndex((r) => r.id === reportId);
    if (idx === -1) throw Object.assign(new Error("Report not found"), { status: 404 });
    const me = loadMockUsers().find((u) => u.id === getCurrentUserId());
    const updated: import("@/types").Report = {
      ...reports[idx],
      status,
      resolvedAt: status !== "OPEN" ? new Date().toISOString() : undefined,
      resolvedByName: status !== "OPEN" ? me?.name : undefined,
    };
    reports[idx] = updated;
    saveMockReports(reports);
    return updated;
  },

  async adminModerateSurplus(surplusId: number, status: string): Promise<import("@/types").Surplus> {
    await delay();
    requireAdmin();
    const all = loadMockSurplus();
    const idx = all.findIndex((s) => s.id === surplusId);
    if (idx === -1) throw Object.assign(new Error("Surplus not found"), { status: 404 });
    const validStatuses = ["DRAFT", "AVAILABLE", "RESERVED", "WAITING_PICKUP", "PICKED_UP", "EXPIRED", "CANCELLED"];
    if (!validStatuses.includes(status) || status === "DRAFT") {
      throw Object.assign(new Error("Invalid status"), { status: 400 });
    }
    all[idx] = { ...all[idx], status: status as import("@/types").Surplus["status"] };
    saveMockSurplus(all);
    return all[idx];
  },

  // ---- AI (UC-23, UC-24) ----
  // Local fallback that mirrors the backend's heuristic engine so the
  // frontend works even with USE_MOCK = true and no backend running.
  async aiEstimateShelfLife(req: ShelfLifeRequest): Promise<ShelfLifeEstimate> {
    await delay(500);
    const t = (req.foodTitle + " " + (req.category ?? "")).toLowerCase();
    let hours: number, conf: "low" | "medium" | "high";
    const tips: string[] = [];

    if (/(bread|loaf|baguette|bakery|croissant|pastry|cake)/.test(t)) {
      hours = 72; conf = "high";
      tips.push("Store in a paper bag at room temperature.");
      tips.push("Avoid plastic — it traps moisture.");
    } else if (/(milk|yogurt|yoghurt|dairy|cheese)/.test(t)) {
      hours = 72; conf = "high";
      tips.push("Keep refrigerated below 4°C.");
      tips.push("Seal tightly after opening.");
    } else if (/(salad|leafy|spinach|lettuce|herbs)/.test(t)) {
      hours = 48; conf = "high";
      tips.push("Wash and dry before storing.");
      tips.push("Wrap in a damp cloth and refrigerate.");
    } else if (/(tomato|cucumber|zucchini|pepper|vegetable|produce|fruit|apple|banana|berry)/.test(t)) {
      hours = 96; conf = "medium";
      tips.push("Refrigerate most fruits and vegetables separately from bananas.");
      tips.push("Do not wash berries until ready to eat.");
    } else if (/(rice|pasta|couscous|cooked|meal|stew|soup|prepared)/.test(t)) {
      hours = 48; conf = "high";
      tips.push("Refrigerate within 2 hours of cooking.");
      tips.push("Consume within 2 days, or freeze for longer storage.");
    } else if (/(meat|chicken|beef|fish|seafood)/.test(t)) {
      hours = 24; conf = "high";
      tips.push("Keep refrigerated at 0–4°C.");
      tips.push("Cook or freeze within 24 hours.");
    } else if (/(canned|jar|dry|pantry|lentil)/.test(t)) {
      hours = 24 * 180; conf = "high";
      tips.push("Store in a cool, dry place.");
    } else {
      hours = 48; conf = "low";
      tips.push("When in doubt, refrigerate and cover.");
    }

    return {
      foodTitle: req.foodTitle,
      estimatedHours: hours,
      displayEstimate: prettyHours(hours),
      confidence: conf,
      storageTips: tips,
      reasoning: "Local heuristic estimate (no API key configured).",
      source: "fallback",
    };
  },

  async aiSuggestRecipes(req: RecipesRequest): Promise<RecipesResponse> {
    await delay(600);
    const ingredients: string[] = [];
    if (req.surplusId) {
      const s = loadMockSurplus().find((x) => x.id === req.surplusId);
      if (s) {
        ingredients.push(s.title);
        if (s.description) for (const t of s.description.split(/[,;\n]/)) {
          const v = t.trim();
          if (v && v.length < 60) ingredients.push(v);
        }
        if (s.categoryName) ingredients.push(s.categoryName);
      }
    }
    if (req.ingredients) for (const i of req.ingredients) {
      if (i && i.trim()) ingredients.push(i.trim());
    }
    if (ingredients.length === 0) {
      throw Object.assign(new Error("Provide either a surplusId or ingredients"), { status: 400 });
    }
    const joined = ingredients.join(" ").toLowerCase();
    const out: import("@/types").RecipeSuggestion[] = [];

    if (/(bread|loaf|baguette|bakery)/.test(joined)) {
      out.push({
        title: "Crispy homemade breadcrumbs",
        description: "Turn day-old bread into golden breadcrumbs — perfect for coating or topping.",
        ingredients: ["bread", "olive oil", "salt"],
        steps: [
          "Tear the bread into chunks and pulse in a food processor.",
          "Spread on a baking sheet, drizzle with olive oil and salt.",
          "Bake at 180°C for 8–10 minutes until golden and dry.",
        ],
        prepTime: "15 min",
        difficulty: "Easy",
        servings: 4,
      });
    }
    if (/(vegetable|tomato|zucchini|pepper|produce|fruit|salad)/.test(joined)) {
      out.push({
        title: "Garden veggie sauté",
        description: "A quick, flexible sauté that uses whatever vegetables you have on hand.",
        ingredients: ["mixed vegetables", "olive oil", "garlic", "salt", "pepper"],
        steps: [
          "Heat olive oil in a pan over medium-high heat.",
          "Add minced garlic, cook for 30 seconds.",
          "Add chopped vegetables; sauté 5–8 minutes until tender-crisp.",
        ],
        prepTime: "15 min",
        difficulty: "Easy",
        servings: 2,
      });
    }
    if (/(rice|pasta|couscous|cooked|meal|prepared)/.test(joined)) {
      out.push({
        title: "Quick fried rice",
        description: "Use leftover rice and any vegetables to make a satisfying one-pan meal.",
        ingredients: ["cooked rice", "vegetables", "egg", "soy sauce"],
        steps: [
          "Heat oil in a wok or large pan.",
          "Scramble the egg, set aside.",
          "Stir-fry vegetables 3–4 minutes, add rice and break up clumps.",
          "Return the egg, drizzle soy sauce, toss and serve.",
        ],
        prepTime: "15 min",
        difficulty: "Easy",
        servings: 2,
      });
    }
    if (out.length === 0) {
      out.push({
        title: "Mixed bowl",
        description: "Combine all listed ingredients, season, and enjoy.",
        ingredients,
        steps: [
          "Wash and chop the ingredients.",
          "Combine in a large bowl.",
          "Drizzle with olive oil and season to taste.",
        ],
        prepTime: "10 min",
        difficulty: "Easy",
        servings: 2,
      });
    }
    return { ingredients, recipes: out, source: "fallback" };
  },

  // ---- Notifications ----
  async listNotifications(_userId: number): Promise<import("@/types").Notification[]> {
    await delay(80);
    return loadMockNotifications()
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  },

  async unreadCount(_userId: number): Promise<number> {
    await delay(60);
    return loadMockNotifications().filter((n) => !n.isRead).length;
  },

  async markAsRead(_userId: number, id: number): Promise<import("@/types").Notification> {
    await delay(80);
    const items = loadMockNotifications();
    const idx = items.findIndex((n) => n.id === id);
    if (idx === -1) throw Object.assign(new Error("Notification not found"), { status: 404 });
    items[idx] = { ...items[idx], isRead: true };
    saveMockNotifications(items);
    return items[idx];
  },

  async markAllAsRead(_userId: number): Promise<number> {
    await delay(100);
    const items = loadMockNotifications();
    let updated = 0;
    for (let i = 0; i < items.length; i++) {
      if (!items[i].isRead) {
        items[i] = { ...items[i], isRead: true };
        updated++;
      }
    }
    saveMockNotifications(items);
    return updated;
  },

  /** Used by the mock to emit a "real-time" notification. */
  async pushMockNotification(n: import("@/types").Notification) {
    const items = loadMockNotifications();
    items.unshift(n);
    saveMockNotifications(items);
  },

  // ---- Uploads ----
  async uploadFile(file: File): Promise<UploadResponse> {
    await delay(700);
    // Store the file as a data URL in localStorage so <img src=…> works.
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
    });
    const photosRaw = localStorage.getItem(MOCK_PHOTOS_KEY);
    const photos = photosRaw ? JSON.parse(photosRaw) : {};
    const filename = `mock_${Date.now()}_${file.name}`;
    photos[filename] = dataUrl;
    localStorage.setItem(MOCK_PHOTOS_KEY, JSON.stringify(photos));
    return { url: `mock-upload://${filename}`, filename, size: file.size };
  },
};

// Resolve a mock-upload:// URL to a data URL for <img src>.
export function resolveMockPhoto(url?: string): string | undefined {
  if (!url) return undefined;
  if (!url.startsWith("mock-upload://")) return url;
  const filename = url.replace("mock-upload://", "");
  const photos = JSON.parse(localStorage.getItem(MOCK_PHOTOS_KEY) || "{}");
  return photos[filename];
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export const api = {
  // -- Auth --
  register: (p: RegisterRequest) =>
    USE_MOCK ? mockApi.register(p) : unwrap(http<{ data: AuthResponse }>("/auth/register", { method: "POST", body: JSON.stringify(p) })),
  login: (p: LoginRequest) =>
    USE_MOCK ? mockApi.login(p) : unwrap(http<{ data: AuthResponse }>("/auth/login", { method: "POST", body: JSON.stringify(p) })),
  me: () => (USE_MOCK ? mockApi.me() : unwrap(http<{ data: User }>("/auth/me"))),

  // -- Categories --
  categories: () =>
    USE_MOCK
      ? mockApi.listCategories()
      : unwrap(http<{ data: Category[] }>("/categories")),

  // -- Surplus --
  listSurplus: (params: SurplusSearchParams = {}) => {
    if (USE_MOCK) return mockApi.listSurplus(params);
    const qs = new URLSearchParams();
    if (params.categoryId) qs.set("categoryId", String(params.categoryId));
    if (params.q) qs.set("q", params.q);
    if (params.lat != null) qs.set("lat", String(params.lat));
    if (params.lng != null) qs.set("lng", String(params.lng));
    if (params.radius) qs.set("radius", String(params.radius));
    if (params.expiresWithin) qs.set("expiresWithin", String(params.expiresWithin));
    const suffix = qs.toString() ? `?${qs}` : "";
    return unwrap(http<{ data: Surplus[] }>(`/surplus${suffix}`));
  },

  recentSurplus: () =>
    USE_MOCK
      ? mockApi.recentSurplus()
      : unwrap(http<{ data: Surplus[] }>("/surplus/recent")),

  mySurplus: () => {
    if (USE_MOCK) {
      const token = tokenStorage.getAccess();
      const userId = token ? Number(token.split(".")[1]) : 0;
      return mockApi.mySurplus(userId);
    }
    return unwrap(http<{ data: Surplus[] }>("/surplus/mine"));
  },

  getSurplus: (id: number) =>
    USE_MOCK
      ? mockApi.getSurplus(id)
      : unwrap(http<{ data: Surplus }>(`/surplus/${id}`)),

  createSurplus: (p: SurplusRequest) => {
    if (USE_MOCK) {
      const token = tokenStorage.getAccess();
      const userId = token ? Number(token.split(".")[1]) : 0;
      return mockApi.createSurplus(userId, p);
    }
    return unwrap(http<{ data: Surplus }>("/surplus", { method: "POST", body: JSON.stringify(p) }));
  },

  updateSurplus: (id: number, p: SurplusRequest) => {
    if (USE_MOCK) {
      const token = tokenStorage.getAccess();
      const userId = token ? Number(token.split(".")[1]) : 0;
      return mockApi.updateSurplus(userId, id, p);
    }
    return unwrap(http<{ data: Surplus }>(`/surplus/${id}`, { method: "PUT", body: JSON.stringify(p) }));
  },

  publishSurplus: (id: number) => {
    if (USE_MOCK) {
      const token = tokenStorage.getAccess();
      const userId = token ? Number(token.split(".")[1]) : 0;
      return mockApi.publishSurplus(userId, id);
    }
    return unwrap(http<{ data: Surplus }>(`/surplus/${id}/publish`, { method: "PUT" }));
  },

  deleteSurplus: (id: number) => {
    if (USE_MOCK) {
      const token = tokenStorage.getAccess();
      const userId = token ? Number(token.split(".")[1]) : 0;
      return mockApi.deleteSurplus(userId, id);
    }
    return unwrap(http<{ data: null }>(`/surplus/${id}`, { method: "DELETE" }));
  },

  // -- Reservations --
  createReservation: (payload: CreateReservationRequest) => {
    if (USE_MOCK) return mockApi.createReservation(getCurrentUserId(), payload);
    return unwrap(http<{ data: Reservation }>("/reservations", {
      method: "POST",
      body: JSON.stringify(payload),
    }));
  },

  myReservations: () => {
    if (USE_MOCK) return mockApi.myReservations(getCurrentUserId());
    return unwrap(http<{ data: Reservation[] }>("/reservations/mine"));
  },

  receivedReservations: () => {
    if (USE_MOCK) return mockApi.receivedReservations(getCurrentUserId());
    return unwrap(http<{ data: Reservation[] }>("/reservations/received"));
  },

  acceptReservation: (id: number) => {
    if (USE_MOCK) return mockApi.transitionReservation(getCurrentUserId(), id, "accept");
    return unwrap(http<{ data: Reservation }>(`/reservations/${id}/accept`, { method: "PUT" }));
  },
  rejectReservation: (id: number) => {
    if (USE_MOCK) return mockApi.transitionReservation(getCurrentUserId(), id, "reject");
    return unwrap(http<{ data: Reservation }>(`/reservations/${id}/reject`, { method: "PUT" }));
  },
  cancelReservation: (id: number) => {
    if (USE_MOCK) return mockApi.transitionReservation(getCurrentUserId(), id, "cancel");
    return unwrap(http<{ data: Reservation }>(`/reservations/${id}/cancel`, { method: "PUT" }));
  },
  confirmPickup: (id: number) => {
    if (USE_MOCK) return mockApi.transitionReservation(getCurrentUserId(), id, "confirm");
    return unwrap(http<{ data: Reservation }>(`/reservations/${id}/confirm`, { method: "PUT" }));
  },
  completeReservation: (id: number) => {
    if (USE_MOCK) return mockApi.transitionReservation(getCurrentUserId(), id, "complete");
    return unwrap(http<{ data: Reservation }>(`/reservations/${id}/complete`, { method: "PUT" }));
  },

  // -- Uploads --
  upload: (file: File) =>
    USE_MOCK
      ? mockApi.uploadFile(file)
      : (() => {
          const fd = new FormData();
          fd.append("file", file);
          return httpUpload<{ data: UploadResponse }>("/uploads", fd).then((r) => r.data);
        })(),

  // -- Reports --
  createReport: (req: import("@/types").CreateReportRequest) => {
    if (USE_MOCK) return mockApi.createReport(getCurrentUserId(), req);
    return unwrap(http<{ data: import("@/types").Report }>("/reports", {
      method: "POST",
      body: JSON.stringify(req),
    }));
  },

  // -- Admin --
  adminListUsers: (params: { q?: string; role?: string } = {}) => {
    if (USE_MOCK) return mockApi.adminListUsers(params.q ?? "", params.role ?? "");
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.role) qs.set("role", params.role);
    const suffix = qs.toString() ? `?${qs}` : "";
    return unwrap(http<{ data: import("@/types").UserAdmin[] }>(`/admin/users${suffix}`));
  },

  adminToggleUserStatus: (id: number) => {
    if (USE_MOCK) return mockApi.adminToggleUserStatus(id);
    return unwrap(http<{ data: import("@/types").UserAdmin }>(`/admin/users/${id}/toggle-status`, { method: "PUT" }));
  },

  adminGetStats: () => {
    if (USE_MOCK) return mockApi.adminGetStats();
    return unwrap(http<{ data: import("@/types").PlatformStats }>("/admin/stats"));
  },

  adminListReports: () => {
    if (USE_MOCK) return mockApi.adminListReports();
    return unwrap(http<{ data: import("@/types").Report[] }>("/admin/reports"));
  },

  adminUpdateReportStatus: (id: number, status: "OPEN" | "REVIEWED" | "RESOLVED") => {
    if (USE_MOCK) return mockApi.adminUpdateReportStatus(id, status);
    return unwrap(http<{ data: import("@/types").Report }>(`/admin/reports/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }));
  },

  adminModerateSurplus: (id: number, status: string) => {
    if (USE_MOCK) return mockApi.adminModerateSurplus(id, status);
    return unwrap(http<{ data: import("@/types").Surplus }>(`/admin/surplus/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }));
  },

  // -- AI --
  aiEstimateShelfLife: (req: ShelfLifeRequest) => {
    if (USE_MOCK) return mockApi.aiEstimateShelfLife(req);
    return unwrap(http<{ data: ShelfLifeEstimate }>("/ai/shelf-life", {
      method: "POST",
      body: JSON.stringify(req),
    }));
  },

  aiSuggestRecipes: (req: RecipesRequest) => {
    if (USE_MOCK) return mockApi.aiSuggestRecipes(req);
    return unwrap(http<{ data: RecipesResponse }>("/ai/recipes", {
      method: "POST",
      body: JSON.stringify(req),
    }));
  },

  // -- Notifications --
  listNotifications: () => {
    if (USE_MOCK) return mockApi.listNotifications(getCurrentUserId());
    return unwrap(http<{ data: import("@/types").Notification[] }>("/notifications"));
  },
  unreadCount: () => {
    if (USE_MOCK) return mockApi.unreadCount(getCurrentUserId());
    return unwrap(http<{ data: { count: number } }>("/notifications/unread-count")).then((d) => d.count);
  },
  markAsRead: (id: number) => {
    if (USE_MOCK) return mockApi.markAsRead(getCurrentUserId(), id);
    return unwrap(http<{ data: import("@/types").Notification }>(`/notifications/${id}/read`, { method: "PUT" }));
  },
  markAllAsRead: () => {
    if (USE_MOCK) return mockApi.markAllAsRead(getCurrentUserId());
    return unwrap(http<{ data: { updated: number } }>("/notifications/read-all", { method: "PUT" })).then((d) => d.updated);
  },
};

export { API_BASE_URL };
