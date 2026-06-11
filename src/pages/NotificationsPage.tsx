import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Check,
  ChefHat,
  Clock,
  HandHeart,
  Inbox,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { Button } from "@/components/Button";
import { Spinner } from "@/components/Spinner";
import { useNotificationStore } from "@/store/notificationStore";
import { cn } from "@/utils/cn";
import type { NotificationType } from "@/types";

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

function fullDate(iso: string) {
  return new Date(iso).toLocaleString();
}

export default function NotificationsPage() {
  const items = useNotificationStore((s) => s.items);
  const isLoading = useNotificationStore((s) => s.isLoading);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const load = useNotificationStore((s) => s.load);

  useEffect(() => {
    void load();
  }, [load]);

  const unread = items.filter((n) => !n.isRead).length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-slate-600">
            {unread > 0 ? `You have ${unread} unread notification${unread === 1 ? "" : "s"}.` : "You're all caught up."}
          </p>
        </div>
        {unread > 0 && (
          <Button variant="secondary" onClick={() => void markAllAsRead()}>
            <Check className="h-4 w-4" /> Mark all as read
          </Button>
        )}
      </div>

      {isLoading && items.length === 0 ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">No notifications yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            We'll let you know when something interesting happens.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => {
            const Icon = TYPE_ICONS[n.type] ?? ChefHat;
            const color = TYPE_COLORS[n.type] ?? "bg-slate-100 text-slate-700";
            const inner = (
              <div
                className={cn(
                  "flex items-start gap-3 rounded-2xl border bg-white p-4 transition-shadow hover:shadow-sm",
                  n.isRead ? "border-slate-200" : "border-emerald-200"
                )}
              >
                <span className={cn("flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl", color)}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className={cn("text-sm font-semibold text-slate-900", n.isRead && "font-normal text-slate-700")}>
                      {n.title}
                    </p>
                    {!n.isRead && (
                      <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500" />
                    )}
                  </div>
                  {n.message && (
                    <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                  )}
                  <p className="mt-1 text-xs text-slate-400" title={fullDate(n.createdAt)}>
                    {fullDate(n.createdAt)}
                  </p>
                </div>
              </div>
            );
            return (
              <li key={n.id}>
                {n.link ? (
                  <Link
                    to={n.link}
                    onClick={() => { if (!n.isRead) void markAsRead(n.id); }}
                    className="block"
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => { if (!n.isRead) void markAsRead(n.id); }}
                    className="block w-full text-left"
                  >
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
