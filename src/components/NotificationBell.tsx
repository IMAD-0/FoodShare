import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Check,
  ChefHat,
  Clock,
  HandHeart,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { useNotificationStore } from "@/store/notificationStore";
import { cn } from "@/utils/cn";
import type { Notification, NotificationType } from "@/types";

const TYPE_ICONS: Record<NotificationType, React.ComponentType<{ className?: string }>> = {
  NEW_RESERVATION: HandHeart,
  RESERVATION_ACCEPTED: Check,
  RESERVATION_REJECTED: X,
  RESERVATION_CANCELLED: X,
  PICKUP_CONFIRMED: Truck,
  PICKUP_COMPLETED: Check,
  NEW_RATING: Sparkles,
  EXPIRATION_WARNING: Clock,
  SURPLUS_EXPIRED: Clock,
  SYSTEM: Bell,
};

const TYPE_COLORS: Record<NotificationType, string> = {
  NEW_RESERVATION: "bg-amber-100 text-amber-700",
  RESERVATION_ACCEPTED: "bg-sky-100 text-sky-700",
  RESERVATION_REJECTED: "bg-red-100 text-red-700",
  RESERVATION_CANCELLED: "bg-slate-100 text-slate-700",
  PICKUP_CONFIRMED: "bg-sky-100 text-sky-700",
  PICKUP_COMPLETED: "bg-emerald-100 text-emerald-700",
  NEW_RATING: "bg-violet-100 text-violet-700",
  EXPIRATION_WARNING: "bg-amber-100 text-amber-700",
  SURPLUS_EXPIRED: "bg-red-100 text-red-700",
  SYSTEM: "bg-slate-100 text-slate-700",
};

function timeAgo(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function NotificationBell() {
  const items = useNotificationStore((s) => s.items);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const load = useNotificationStore((s) => s.load);

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const recent = items.slice(0, 5);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span
            className={cn(
              "absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white",
              unreadCount > 9 && "px-1.5"
            )}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => void markAllAsRead()}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {recent.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-slate-500">
                <Bell className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-2">No notifications yet</p>
              </li>
            ) : (
              recent.map((n) => (
                <NotificationRow
                  key={n.id}
                  notification={n}
                  onClick={() => {
                    if (!n.isRead) void markAsRead(n.id);
                    setOpen(false);
                  }}
                />
              ))
            )}
          </ul>
          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            See all notifications →
          </Link>
        </div>
      )}
    </div>
  );
}

function NotificationRow({
  notification,
  onClick,
}: {
  notification: Notification;
  onClick: () => void;
}) {
  const Icon = TYPE_ICONS[notification.type] ?? ChefHat;
  const color = TYPE_COLORS[notification.type] ?? "bg-slate-100 text-slate-700";
  const className = cn(
    "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50",
    !notification.isRead && "bg-emerald-50/50"
  );
  const content = (
    <>
      <span className={cn("flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg", color)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className={cn("text-sm font-medium text-slate-900", notification.isRead && "font-normal text-slate-700")}>
            {notification.title}
          </p>
          {!notification.isRead && (
            <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500" />
          )}
        </div>
        {notification.message && (
          <p className="line-clamp-2 text-xs text-slate-500">{notification.message}</p>
        )}
        <p className="mt-1 text-[11px] text-slate-400">{timeAgo(notification.createdAt)}</p>
      </div>
    </>
  );
  if (notification.link) {
    return (
      <li>
        <Link to={notification.link} onClick={onClick} className={className}>
          {content}
        </Link>
      </li>
    );
  }
  return (
    <li>
      <button onClick={onClick} className={className}>
        {content}
      </button>
    </li>
  );
}
