import { Link } from "react-router-dom";
import { Calendar, Check, Clock, MapPin, MessageCircle, X } from "lucide-react";
import type { Reservation, ReservationStatus } from "@/types";
import { resolveMockPhoto } from "@/lib/api";
import { cn } from "@/utils/cn";

const statusStyles: Record<ReservationStatus, string> = {
  PENDING:    "bg-amber-100 text-amber-800",
  ACCEPTED:   "bg-sky-100 text-sky-800",
  REJECTED:   "bg-red-100 text-red-800",
  CANCELLED:  "bg-slate-100 text-slate-700",
  COMPLETED:  "bg-emerald-100 text-emerald-800",
  NO_SHOW:    "bg-red-100 text-red-800",
};

/** Generic status pill — accepts any string status and falls back to slate. */
export function StatusPill({ status }: { status: string }) {
  const style = (statusStyles as Record<string, string>)[status] ?? "bg-slate-100 text-slate-700";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", style)}>
      {status.replace("_", " ")}
    </span>
  );
}

function timeAgo(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function ReservationCard({ reservation }: { reservation: Reservation }) {
  const photo = resolveMockPhoto(reservation.surplus.photoUrl);
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col sm:flex-row">
        {/* Surplus image */}
        <div className="relative h-40 w-full flex-shrink-0 bg-slate-100 sm:h-auto sm:w-48">
          {photo ? (
            <img src={photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-4xl">🥗</div>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link to={`/surplus/${reservation.surplus.id}`} className="line-clamp-1 text-base font-semibold text-slate-900 hover:underline">
                {reservation.surplus.title}
              </Link>
              <p className="mt-0.5 text-xs text-slate-500">
                {reservation.surplus.categoryName} · {reservation.surplus.quantity}
              </p>
            </div>
            <StatusPill status={reservation.status} />
          </div>

          {reservation.message && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <MessageCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
              <span className="line-clamp-2">{reservation.message}</span>
            </div>
          )}

          <div className="mt-3 grid gap-1.5 text-xs text-slate-500 sm:grid-cols-2">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              <span className="truncate">{reservation.surplus.pickupAddress}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>Expires {new Date(reservation.surplus.expirationDateTime).toLocaleString()}</span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                {reservation.beneficiary.name.charAt(0).toUpperCase()}
              </span>
              <div className="leading-tight">
                <p className="text-xs font-medium text-slate-900">{reservation.beneficiary.name}</p>
                <p className="text-[11px] text-slate-400">
                  Beneficiary · requested {timeAgo(reservation.createdAt)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Clock className="h-3 w-3" />
              {timeAgo(reservation.updatedAt)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Re-export the icon buttons so pages can compose them
export { Check, X };
