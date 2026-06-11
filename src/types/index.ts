// ============================================================================
// FoodShare - TypeScript Types
// These types mirror the Spring Boot DTOs (backend/dto/).
// Keep them in sync by updating both sides together.
// ============================================================================

export type UserRole = "USER" | "ADMIN";

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  trustScore: number;
  isActive: boolean;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  timestamp: string;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string>;
  status: number;
  timestamp: string;
}

// ---------- Categories ----------
export interface Category {
  id: number;
  name: string;
  icon?: string;
  description?: string;
}

// ---------- Surplus ----------
export type SurplusStatus =
  | "DRAFT"
  | "AVAILABLE"
  | "RESERVED"
  | "WAITING_PICKUP"
  | "PICKED_UP"
  | "EXPIRED"
  | "CANCELLED";

export interface DonorSummary {
  id: number;
  name: string;
  avatarUrl?: string;
  trustScore: number;
}

export interface Surplus {
  id: number;
  title: string;
  description?: string;
  photoUrl?: string;
  quantity: string;
  conservationDuration?: string;
  expirationDateTime: string; // ISO date
  pickupAddress: string;
  latitude: number;
  longitude: number;
  instructions?: string;
  status: SurplusStatus;
  categoryId: number;
  categoryName?: string;
  categoryIcon?: string;
  donor: DonorSummary;
  createdAt: string;
  updatedAt: string;
}

export interface SurplusRequest {
  title: string;
  description?: string;
  photoUrl?: string;
  quantity: string;
  conservationDuration?: string;
  expirationDateTime: string;
  pickupAddress: string;
  latitude: number;
  longitude: number;
  instructions?: string;
  categoryId: number;
  /** When true, the new surplus is published as AVAILABLE immediately. */
  publish?: boolean;
}

/** Query parameters accepted by GET /api/surplus */
export interface SurplusSearchParams {
  categoryId?: number;
  q?: string;
  /** User's latitude — enables distance filtering */
  lat?: number;
  /** User's longitude — enables distance filtering */
  lng?: number;
  /** Max distance in km (requires lat + lng) */
  radius?: number;
  /** Only show items expiring within this many hours */
  expiresWithin?: number;
}

// ---------- Reservations ----------
export type ReservationStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED"
  | "WAITING_PICKUP"
  | "NO_SHOW";

export interface UserSummary {
  id: number;
  name: string;
  avatarUrl?: string;
  trustScore: number;
}

export interface ReservationSurplus {
  id: number;
  title: string;
  photoUrl?: string;
  quantity: string;
  status: SurplusStatus;
  categoryId: number;
  categoryName?: string;
  pickupAddress: string;
  expirationDateTime: string;
}

export interface Reservation {
  id: number;
  status: ReservationStatus;
  message?: string;
  surplus: ReservationSurplus;
  beneficiary: UserSummary;
  donor: UserSummary;
  pickupScheduledAt?: string;
  pickupConfirmedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReservationRequest {
  /** Body sent to POST /api/reservations */
  surplusId: number;
  message?: string;
}

// ---------- Admin ----------
export interface UserAdmin {
  id: number;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  role: UserRole;
  trustScore: number;
  createdAt: string;
}

export interface PlatformStats {
  totalUsers: number;
  activeUsers: number;
  adminUsers: number;
  surplusByStatus: Record<string, number>;
  reservationsByStatus: Record<string, number>;
  totalSurplus: number;
  totalReservations: number;
  completedTransactions: number;
  openReports: number;
  generatedAt: string;
}

// ---------- Reports ----------
export type ReportStatus = "OPEN" | "REVIEWED" | "RESOLVED";

export interface ReporterSummary {
  id: number;
  name: string;
  email: string;
}

export interface Report {
  id: number;
  reporter: ReporterSummary;
  surplusId?: number;
  surplusTitle?: string;
  reason: string;
  description?: string;
  status: ReportStatus;
  resolvedByName?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface CreateReportRequest {
  surplusId?: number;
  reason: string;
  description?: string;
}

// ---------- AI ----------
export interface ShelfLifeRequest {
  foodTitle: string;
  category?: string;
  description?: string;
}

export interface ShelfLifeEstimate {
  foodTitle: string;
  estimatedHours: number;
  displayEstimate: string;
  confidence: "low" | "medium" | "high";
  storageTips: string[];
  reasoning: string;
  source: "gemini" | "fallback";
}

export interface RecipesRequest {
  surplusId?: number;
  ingredients?: string[];
  count?: number;
}

export interface RecipeSuggestion {
  title: string;
  description: string;
  ingredients: string[];
  steps: string[];
  prepTime: string;
  difficulty: "Easy" | "Medium" | "Hard";
  servings: number;
}

export interface RecipesResponse {
  ingredients: string[];
  recipes: RecipeSuggestion[];
  source: "gemini" | "fallback";
}

// ---------- Notifications ----------
export type NotificationType =
  | "NEW_RESERVATION"
  | "RESERVATION_ACCEPTED"
  | "RESERVATION_REJECTED"
  | "RESERVATION_CANCELLED"
  | "PICKUP_CONFIRMED"
  | "PICKUP_COMPLETED"
  | "NEW_RATING"
  | "EXPIRATION_WARNING"
  | "SURPLUS_EXPIRED"
  | "SYSTEM";

export interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  message?: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface UploadResponse {
  url: string;
  filename: string;
  size: number;
}
