import { useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Toaster } from "@/components/Toast";
import { useAuthStore } from "@/store/authStore";
import { useNotificationsStream } from "@/hooks/useNotificationsStream";
import HomePage from "@/pages/HomePage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import NotFoundPage from "@/pages/NotFoundPage";
import DiscoverPage from "@/pages/DiscoverPage";
import DonatePage from "@/pages/DonatePage";
import MySurplusPage from "@/pages/MySurplusPage";
import SurplusDetailPage from "@/pages/SurplusDetailPage";
import ReservationsPage from "@/pages/ReservationsPage";
import NotificationsPage from "@/pages/NotificationsPage";
import AdminPage from "@/pages/AdminPage";
import ProfilePage from "@/pages/ProfilePage";

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);
  // One global subscription to the notifications stream (WebSocket in real
  // backend, polling fallback in mock mode). Mounted here so it survives
  // page navigation.
  useNotificationsStream();

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />

          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/surplus/:id" element={<SurplusDetailPage />} />

          {/* Auth-only */}
          <Route
            path="/donate"
            element={
              <ProtectedRoute>
                <DonatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-surplus"
            element={
              <ProtectedRoute>
                <MySurplusPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reservations"
            element={
              <ProtectedRoute>
                <ReservationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
      <Toaster />
    </BrowserRouter>
  );
}
