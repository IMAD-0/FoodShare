import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ClipboardList,
  HandHeart,
  Inbox,
  Truck,
  X,
} from "lucide-react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { ReservationCard, StatusPill } from "@/components/ReservationCard";
import { Spinner } from "@/components/Spinner";
import { toast } from "@/components/Toast";
import { useReservationStore } from "@/store/reservationStore";
import type { Reservation, ReservationStatus } from "@/types";
import { cn } from "@/utils/cn";

type Tab = "mine" | "received";
const ACTIVE_STATUSES: ReservationStatus[] = ["PENDING", "ACCEPTED", "WAITING_PICKUP"];

export default function ReservationsPage() {
  const {
    mine,
    received,
    isLoading,
    loadMine,
    loadReceived,
    accept,
    reject,
    cancel,
    confirmPickup,
    complete,
  } = useReservationStore();
  const [tab, setTab] = useState<Tab>("mine");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ id: number; action: string } | null>(null);

  useEffect(() => {
    loadMine();
    loadReceived();
  }, [loadMine, loadReceived]);

  const runAction = async (
    id: number,
    action: "accept" | "reject" | "cancel" | "confirm" | "complete"
  ) => {
    setBusyId(id);
    try {
      if (action === "accept") await accept(id);
      else if (action === "reject") await reject(id);
      else if (action === "cancel") await cancel(id);
      else if (action === "confirm") await confirmPickup(id);
      else if (action === "complete") await complete(id);
      const messages: Record<typeof action, string> = {
        accept:   "Reservation accepted",
        reject:   "Reservation rejected",
        cancel:   "Reservation cancelled",
        confirm:  "Pickup confirmed",
        complete: "Transaction completed",
      };
      toast.success(messages[action]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyId(null);
      setConfirmAction(null);
    }
  };

  const items = tab === "mine" ? mine : received;

  // Counters shown on the tabs
  const pendingReceived = received.filter((r) => r.status === "PENDING").length;
  const activeMine = mine.filter((r) => ACTIVE_STATUSES.includes(r.status)).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-start gap-4">
        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <ClipboardList className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Reservations
          </h1>
          <p className="mt-1 text-slate-600">
            Track reservations you have made and received.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button
          onClick={() => setTab("mine")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
            tab === "mine" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-100"
          )}
        >
          <HandHeart className="h-4 w-4" />
          I requested
          {activeMine > 0 && (
            <span className={cn(
              "rounded-full px-2 py-0.5 text-xs",
              tab === "mine" ? "bg-white/20" : "bg-emerald-100 text-emerald-700"
            )}>
              {activeMine}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab("received")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
            tab === "received" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-100"
          )}
        >
          <Inbox className="h-4 w-4" />
          I received
          {pendingReceived > 0 && (
            <span className={cn(
              "rounded-full px-2 py-0.5 text-xs",
              tab === "received" ? "bg-white/20" : "bg-amber-100 text-amber-800"
            )}>
              {pendingReceived}
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      {isLoading && items.length === 0 ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : items.length === 0 ? (
        <EmptyState tab={tab} />
      ) : (
        <div className="space-y-4">
          {items.map((r) => (
            <div key={r.id} className="space-y-3">
              <ReservationCard reservation={r} />
              <ActionRow
                tab={tab}
                reservation={r}
                busy={busyId === r.id}
                onAction={(a) => {
                  if (a === "reject" || a === "cancel" || a === "complete") {
                    setConfirmAction({ id: r.id, action: a });
                  } else {
                    runAction(r.id, a);
                  }
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Confirm dialog for irreversible-ish actions */}
      <Modal
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction?.action === "reject" ? "Reject this request?" :
          confirmAction?.action === "cancel" ? "Cancel your reservation?" :
          "Mark as completed?"
        }
        size="sm"
      >
        <p className="text-sm text-slate-600">
          {confirmAction?.action === "reject" &&
            "The surplus will be released and become available to other users again."}
          {confirmAction?.action === "cancel" &&
            "The surplus will be released and become available to other users again."}
          {confirmAction?.action === "complete" &&
            "This will mark the transaction as completed. The donor will be able to rate you."}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmAction(null)}>Keep it</Button>
          <Button
            variant={confirmAction?.action === "complete" ? "primary" : "danger"}
            isLoading={busyId === confirmAction?.id}
            onClick={() => confirmAction && runAction(confirmAction.id, confirmAction.action as "reject" | "cancel" | "complete")}
          >
            {confirmAction?.action === "reject" && <><X className="h-4 w-4" /> Reject</>}
            {confirmAction?.action === "cancel" && <><X className="h-4 w-4" /> Cancel reservation</>}
            {confirmAction?.action === "complete" && <><Check className="h-4 w-4" /> Mark completed</>}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function ActionRow({
  tab,
  reservation,
  busy,
  onAction,
}: {
  tab: Tab;
  reservation: Reservation;
  busy: boolean;
  onAction: (a: "accept" | "reject" | "cancel" | "confirm" | "complete") => void;
}) {
  // Donor actions
  if (tab === "received") {
    switch (reservation.status) {
      case "PENDING":
        return (
          <div className="flex flex-wrap gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <div className="flex flex-1 items-center gap-2 text-sm text-amber-900">
              <StatusPill status={reservation.status} />
              <span>You can accept or reject this request.</span>
            </div>
            <Button size="sm" variant="secondary" isLoading={busy} onClick={() => onAction("reject")}>
              <X className="h-4 w-4" /> Reject
            </Button>
            <Button size="sm" isLoading={busy} onClick={() => onAction("accept")}>
              <Check className="h-4 w-4" /> Accept
            </Button>
          </div>
        );
      case "ACCEPTED":
        return (
          <div className="flex flex-wrap gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
            <div className="flex flex-1 items-center gap-2 text-sm text-sky-900">
              <StatusPill status={reservation.status} />
              <span>Waiting for the beneficiary to confirm pickup.</span>
            </div>
            <Button size="sm" isLoading={busy} onClick={() => onAction("complete")}>
              <Truck className="h-4 w-4" /> Mark picked up
            </Button>
          </div>
        );
      case "WAITING_PICKUP":
        return (
          <div className="flex flex-wrap gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
            <div className="flex flex-1 items-center gap-2 text-sm text-sky-900">
              <StatusPill status={reservation.status} />
              <span>Beneficiary is on the way.</span>
            </div>
            <Button size="sm" isLoading={busy} onClick={() => onAction("complete")}>
              <Truck className="h-4 w-4" /> Mark picked up
            </Button>
          </div>
        );
      default:
        return null;
    }
  } else {
    // Beneficiary actions
    switch (reservation.status) {
      case "PENDING":
        return (
          <div className="flex flex-wrap gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <div className="flex flex-1 items-center gap-2 text-sm text-amber-900">
              <StatusPill status={reservation.status} />
              <span>Waiting for the donor to accept.</span>
            </div>
            <Button size="sm" variant="secondary" isLoading={busy} onClick={() => onAction("cancel")}>
              <X className="h-4 w-4" /> Cancel
            </Button>
          </div>
        );
      case "ACCEPTED":
        return (
          <div className="flex flex-wrap gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
            <div className="flex flex-1 items-center gap-2 text-sm text-sky-900">
              <StatusPill status={reservation.status} />
              <span>Donor accepted! Confirm when you&apos;re on the way.</span>
            </div>
            <Button size="sm" variant="secondary" isLoading={busy} onClick={() => onAction("cancel")}>
              <X className="h-4 w-4" /> Cancel
            </Button>
            <Button size="sm" isLoading={busy} onClick={() => onAction("confirm")}>
              <Truck className="h-4 w-4" /> Confirm pickup
            </Button>
          </div>
        );
      case "WAITING_PICKUP":
        return (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <div className="flex items-center gap-2">
              <StatusPill status={reservation.status} />
              <span>You confirmed pickup — head over to <strong>{reservation.surplus.pickupAddress}</strong> and meet the donor.</span>
            </div>
          </div>
        );
      default:
        return null;
    }
  }
}

function EmptyState({ tab }: { tab: Tab }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
      {tab === "mine" ? (
        <HandHeart className="mx-auto h-10 w-10 text-slate-400" />
      ) : (
        <Inbox className="mx-auto h-10 w-10 text-slate-400" />
      )}
      <h3 className="mt-3 text-base font-semibold text-slate-900">
        {tab === "mine" ? "No reservations yet" : "No incoming requests"}
      </h3>
      <p className="mt-1 text-sm text-slate-500">
        {tab === "mine"
          ? "Browse the discover page and reserve surplus in your area."
          : "When someone reserves your surplus, it will appear here."}
      </p>
      {tab === "mine" && (
        <Link to="/discover" className="mt-4 inline-block">
          <Button>Browse surplus</Button>
        </Link>
      )}
    </div>
  );
}
