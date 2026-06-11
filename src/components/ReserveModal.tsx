import { useState, type FormEvent } from "react";
import { HandHeart, Loader2, MapPin } from "lucide-react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/Button";
import { Textarea } from "@/components/Textarea";
import { useReservationStore } from "@/store/reservationStore";
import { toast } from "@/components/Toast";
import type { Surplus } from "@/types";

interface ReserveModalProps {
  surplus: Surplus;
  open: boolean;
  onClose: () => void;
  onReserved?: (reservationId: number) => void;
}

/**
 * Beneficiary confirmation modal (UC-13).
 * Creates a PENDING reservation and locks the surplus to RESERVED.
 */
export function ReserveModal({ surplus, open, onClose, onReserved }: ReserveModalProps) {
  const create = useReservationStore((s) => s.create);
  const isLoading = useReservationStore((s) => s.isLoading);
  const [message, setMessage] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const r = await create({
        surplusId: surplus.id,
        message: message.trim() || undefined,
      });
      toast.success("Reservation sent — waiting for the donor to accept");
      setMessage("");
      onClose();
      onReserved?.(r.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Reservation failed");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Reserve this surplus" size="md">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <HandHeart className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">{surplus.title}</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3 w-3" /> {surplus.pickupAddress}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{surplus.quantity}</p>
          </div>
        </div>

        <Textarea
          label="Message to the donor (optional)"
          placeholder="Hi! I can pick it up at 6pm, is that OK?"
          rows={3}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <p>
            Once you confirm, the donor will receive your request and can accept or reject it.
            The surplus will be hidden from other users while your request is being processed.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <HandHeart className="h-4 w-4" />}
            Confirm reservation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
