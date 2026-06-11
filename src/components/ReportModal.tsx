import { useState, type FormEvent } from "react";
import { Flag, Loader2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/Button";
import { Select } from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { toast } from "@/components/Toast";
import { api } from "@/lib/api";
import type { Surplus } from "@/types";

const REASONS = [
  { value: "Misleading information", label: "Misleading information" },
  { value: "Inappropriate content",  label: "Inappropriate content" },
  { value: "Spam or duplicate",      label: "Spam or duplicate" },
  { value: "Safety concern",         label: "Safety concern" },
  { value: "Harassment",             label: "Harassment" },
  { value: "Other",                  label: "Other" },
];

interface ReportModalProps {
  surplus: Surplus;
  open: boolean;
  onClose: () => void;
}

/** Lets an authenticated user file a report against a surplus (UC-19). */
export function ReportModal({ surplus, open, onClose }: ReportModalProps) {
  const [reason, setReason] = useState("Misleading information");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createReport({
        surplusId: surplus.id,
        reason,
        description: description.trim() || undefined,
      });
      toast.success("Thank you — admins will review this report");
      setDescription("");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit report");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Report this surplus" size="md">
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          You are about to report{" "}
          <span className="font-semibold">{surplus.title}</span>. An admin will review it.
        </div>
        <Select
          label="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          options={REASONS}
        />
        <Textarea
          label="Details (optional)"
          rows={4}
          maxLength={1000}
          placeholder="Tell us what happened…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            Submit report
          </Button>
        </div>
      </form>
    </Modal>
  );
}
