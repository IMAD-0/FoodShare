import { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { toast } from "@/components/Toast";
import { tokenStorage, USE_MOCK } from "@/lib/api";

/**
 * Connects to the backend's WebSocket when the user is logged in,
 * subscribes to their personal notification queue, and dispatches
 * incoming notifications to the store + a transient toast.
 *
 *   - USE_MOCK = true → falls back to a polling loop that pings the
 *     notifications list every 15 seconds. The real backend will
 *     push via STOMP, but the mock doesn't run a WebSocket server.
 *   - USE_MOCK = false → opens a SockJS / native WebSocket to
 *     /ws, sends a STOMP CONNECT with the JWT, then subscribes
 *     to /user/queue/notifications.
 *
 * Designed to be mounted exactly once at the top of the app.
 */
export function useNotificationsStream() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const push = useNotificationStore((s) => s.push);
  const load = useNotificationStore((s) => s.load);
  const refreshUnread = useNotificationStore((s) => s.refreshUnread);

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    void load();
    void refreshUnread();

    // -------------------------------------------------------------------
    //  Mock-mode "real-time" — poll every 15s
    // -------------------------------------------------------------------
    if (USE_MOCK) {
      const interval = setInterval(() => {
        void refreshUnread();
      }, 15_000);
      return () => clearInterval(interval);
    }

    // -------------------------------------------------------------------
    //  Real WebSocket / STOMP
    // -------------------------------------------------------------------
    let stompClient: { deactivate: () => void } | null = null;
    let cancelled = false;

    (async () => {
      // Dynamic import so the bundle stays small when running with USE_MOCK
      const { Client } = await import("@stomp/stompjs");
      const token = tokenStorage.getAccess();
      if (!token || cancelled) return;

      const client = new Client({
        // Connect via the dev proxy to the Spring Boot server
        brokerURL: `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`,
        connectHeaders: { Authorization: `Bearer ${token}` },
        reconnectDelay: 5000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        onConnect: () => {
          client.subscribe("/user/queue/notifications", (msg: { body: string }) => {
            try {
              const payload = JSON.parse(msg.body);
              push(payload);
              if (payload.title) {
                toast.info(payload.title);
              }
            } catch (e) {
              console.warn("Failed to parse notification payload", e);
            }
          });
        },
        onStompError: (frame: { headers: Record<string, string> }) => {
          console.warn("STOMP error", frame.headers["message"]);
        },
      });

      client.activate();
      stompClient = { deactivate: () => client.deactivate() };
    })();

    return () => {
      cancelled = true;
      stompClient?.deactivate();
    };
  }, [isAuthenticated, user, push, load, refreshUnread]);
}
