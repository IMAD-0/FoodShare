import { Link } from "react-router-dom";
import { Clock, MapPin, Star } from "lucide-react";
import type { Surplus } from "@/types";
import { resolveMockPhoto } from "@/lib/api";
import { cn } from "@/utils/cn";

interface SurplusCardProps {
  surplus: Surplus;
  showStatus?: boolean;
  className?: string;
}

const statusStyles: Record<Surplus["status"], string> = {
  DRAFT:          "bg-slate-100 text-slate-700",
  AVAILABLE:      "bg-emerald-100 text-emerald-700",
  RESERVED:       "bg-amber-100 text-amber-700",
  WAITING_PICKUP: "bg-sky-100 text-sky-700",
  PICKED_UP:      "bg-violet-100 text-violet-700",
  EXPIRED:        "bg-red-100 text-red-700",
  CANCELLED:      "bg-slate-100 text-slate-500 line-through",
};

function timeUntil(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const h = Math.floor(ms / 36e5);
  if (h < 24) return `${h}h left`;
  const d = Math.floor(h / 24);
  return `${d}d left`;
}

export function SurplusCard({ surplus, showStatus = true, className }: SurplusCardProps) {
  const photo = resolveMockPhoto(surplus.photoUrl);
  return (
    <Link
      to={`/surplus/${surplus.id}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md",
        className
      )}
    >
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200">
        {photo ? (
          <img
            src={photo}
            alt={surplus.title}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <span className="text-5xl">🥗</span>
          </div>
        )}
        {showStatus && (
          <span
            className={cn(
              "absolute right-2 top-2 rounded-full px-2 py-0.5 text-xs font-medium",
              statusStyles[surplus.status]
            )}
          >
            {surplus.status.replace("_", " ")}
          </span>
        )}
        {surplus.categoryName && (
          <span className="absolute left-2 top-2 inline-flex items-center rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-700 backdrop-blur">
            {surplus.categoryName}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-semibold text-slate-900">{surplus.title}</h3>
        {surplus.description && (
          <p className="mt-1 line-clamp-2 text-sm text-slate-500">{surplus.description}</p>
        )}

        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>{timeUntil(surplus.expirationDateTime)}</span>
            <span className="text-slate-300">·</span>
            <span className="font-medium text-slate-700">{surplus.quantity}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
            <span className="truncate">{surplus.pickupAddress}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-700">
              {surplus.donor.name.charAt(0).toUpperCase()}
            </span>
            <span className="truncate max-w-[100px]">{surplus.donor.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-medium text-slate-700">
              {surplus.donor.trustScore.toFixed(1)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

// Helper: status badge for tables / headers
export function StatusBadge({ status }: { status: Surplus["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        statusStyles[status]
      )}
    >
      {status.replace("_", " ")}
    </span>
  );
}
