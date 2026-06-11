import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  Flag,
  HandHeart,
  MapPin,
  Package,
  Star,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { StatusBadge } from "@/components/SurplusCard";
import { SurplusForm } from "@/components/SurplusForm";
import { Spinner } from "@/components/Spinner";
import { ReserveModal } from "@/components/ReserveModal";
import { ReportModal } from "@/components/ReportModal";
import { RecipesAssistant } from "@/components/AIAssistantCard";
import { toast } from "@/components/Toast";
import { api, resolveMockPhoto } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { useSurplusStore } from "@/store/surplusStore";
import type { Surplus } from "@/types";

function timeUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const h = Math.floor(ms / 36e5);
  if (h < 1) return `${Math.max(0, Math.floor(ms / 60000))}m left`;
  if (h < 24) return `${h}h left`;
  return `${Math.floor(h / 24)}d ${h % 24}h left`;
}

export default function SurplusDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const remove = useSurplusStore((s) => s.remove);
  const publish = useSurplusStore((s) => s.publish);

  const [surplus, setSurplus] = useState<Surplus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const isOwner = user && surplus && surplus.donor.id === user.id;

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getSurplus(Number(id))
      .then(setSurplus)
      .catch((e) => setError(e instanceof Error ? e.message : "Not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePublish = async () => {
    if (!surplus) return;
    setBusy(true);
    try {
      const updated = await publish(surplus.id);
      setSurplus(updated);
      toast.success("Surplus published");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Publish failed");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!surplus) return;
    setBusy(true);
    try {
      await remove(surplus.id);
      toast.success("Surplus deleted");
      navigate("/my-surplus");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (error || !surplus) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Surplus not found</h1>
        <p className="mt-2 text-slate-600">{error}</p>
        <Link to="/discover" className="mt-6 inline-block">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" /> Back to discover
          </Button>
        </Link>
      </div>
    );
  }

  const photo = resolveMockPhoto(surplus.photoUrl);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/discover"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: image + details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="relative h-72 w-full bg-slate-100">
              {photo ? (
                <img src={photo} alt={surplus.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-7xl">🥗</div>
              )}
              <div className="absolute left-3 top-3 flex gap-2">
                <StatusBadge status={surplus.status} />
                {surplus.categoryName && (
                  <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-slate-700 backdrop-blur">
                    {surplus.categoryName}
                  </span>
                )}
              </div>
            </div>

            <div className="p-6">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                {surplus.title}
              </h1>
              {surplus.description && (
                <p className="mt-3 whitespace-pre-line text-slate-600">{surplus.description}</p>
              )}

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Detail icon={Package} label="Quantity" value={surplus.quantity} />
                {surplus.conservationDuration && (
                  <Detail icon={Clock} label="Conservation" value={surplus.conservationDuration} />
                )}
                <Detail
                  icon={Calendar}
                  label="Expires"
                  value={`${new Date(surplus.expirationDateTime).toLocaleString()} (${timeUntil(surplus.expirationDateTime)})`}
                />
                <Detail
                  icon={MapPin}
                  label="Pickup at"
                  value={surplus.pickupAddress}
                  sub={`${surplus.latitude.toFixed(4)}, ${surplus.longitude.toFixed(4)}`}
                />
              </div>

              {surplus.instructions && (
                <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    Pickup instructions
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-amber-900">
                    {surplus.instructions}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Map */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Pickup location</h2>
            </div>
            <iframe
              title="Pickup map"
              className="h-64 w-full"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${surplus.longitude - 0.02},${surplus.latitude - 0.02},${surplus.longitude + 0.02},${surplus.latitude + 0.02}&layer=mapnik&marker=${surplus.latitude},${surplus.longitude}`}
            />
          </div>

          {/* AI recipe ideas — uses the surplus' title + description + category */}
          <RecipesAssistant surplusId={surplus.id} surplusTitle={surplus.title} />
        </div>

        {/* Right: donor + actions */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Donated by
            </h2>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-base font-semibold text-emerald-700">
                {surplus.donor.name.charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="font-semibold text-slate-900">{surplus.donor.name}</p>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {surplus.donor.trustScore.toFixed(1)} trust score
                </p>
              </div>
            </div>
          </div>

          {isOwner ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                You own this surplus
              </p>
              <p className="mt-1 text-sm text-emerald-900">
                Manage the lifecycle from here.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {surplus.status === "DRAFT" && (
                  <Button isLoading={busy} onClick={handlePublish}>
                    <Edit3 className="h-4 w-4" /> Publish now
                  </Button>
                )}
                {surplus.status !== "PICKED_UP" &&
                  surplus.status !== "EXPIRED" &&
                  surplus.status !== "CANCELLED" && (
                    <Button variant="secondary" onClick={() => setEditing(true)}>
                      <Edit3 className="h-4 w-4" /> Edit
                    </Button>
                  )}
                <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </div>
          ) : surplus.status === "AVAILABLE" ? (
            <div className="rounded-2xl border border-emerald-200 bg-white p-6">
              <p className="text-sm text-slate-600">
                Want this? Send a reservation request to the donor. They can accept or reject.
              </p>
              <Button className="mt-3 w-full" onClick={() => setReserveOpen(true)}>
                <HandHeart className="h-4 w-4" /> Reserve this surplus
              </Button>
              <p className="mt-2 text-center text-xs text-slate-500">
                You can track it in <Link to="/reservations" className="font-medium text-emerald-700 hover:underline">My reservations</Link>
              </p>
            </div>
          ) : surplus.status === "RESERVED" || surplus.status === "WAITING_PICKUP" ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
              <p className="font-medium">Already reserved</p>
              <p className="mt-1 text-amber-800">
                Another beneficiary is on their way. Check back later or browse other surplus.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              This surplus is currently <StatusBadge status={surplus.status} /> and cannot be reserved.
            </div>
          )}

          {/* Report link — visible to authenticated non-owners */}
          {!isOwner && user && (
            <button
              onClick={() => setReportOpen(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <Flag className="h-3.5 w-3.5" /> Report this surplus
            </button>
          )}
        </div>
      </div>

      {/* Edit modal */}
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit surplus" size="lg">
        <SurplusForm
          initial={surplus}
          onSaved={(s) => {
            setSurplus(s);
            setEditing(false);
          }}
          saveLabel="Save changes"
          publishLabel="Save & publish"
        />
      </Modal>

      {/* Delete confirm */}
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete?" size="sm">
        <p className="text-sm text-slate-600">
          This action cannot be undone. The surplus will be permanently removed.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={busy} onClick={handleDelete}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </Modal>

      {/* Reserve modal */}
      <ReserveModal
        surplus={surplus}
        open={reserveOpen}
        onClose={() => setReserveOpen(false)}
        onReserved={() => {
          // Re-fetch the surplus so the new status is reflected
          api.getSurplus(surplus.id).then(setSurplus).catch(() => {});
        }}
      />

      {/* Report modal */}
      <ReportModal
        surplus={surplus}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Icon className="h-3.5 w-3.5" /> {label}
      </p>
      <p className="mt-0.5 text-sm font-medium text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}
