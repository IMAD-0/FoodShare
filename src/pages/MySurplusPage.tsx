import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit3, Eye, HandHeart, Plus, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/Button";
import { SurplusCard } from "@/components/SurplusCard";
import { Modal } from "@/components/Modal";
import { SurplusForm } from "@/components/SurplusForm";
import { Spinner } from "@/components/Spinner";
import { toast } from "@/components/Toast";
import { useSurplusStore } from "@/store/surplusStore";
import { useAuthStore } from "@/store/authStore";
import { resolveMockPhoto } from "@/lib/api";
import type { Surplus } from "@/types";
import { cn } from "@/utils/cn";

export default function MySurplusPage() {
  const { mine, isLoading, loadMine, publish, remove, error } = useSurplusStore();
  const user = useAuthStore((s) => s.user);
  const [editing, setEditing] = useState<Surplus | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Surplus | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  const handlePublish = async (s: Surplus) => {
    setBusy(true);
    try {
      await publish(s.id);
      toast.success("Published — neighbors can now see it");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Publish failed");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await remove(confirmDelete.id);
      toast.success("Surplus deleted");
      setConfirmDelete(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const drafts = mine.filter((s) => s.status === "DRAFT");
  const active = mine.filter((s) => s.status !== "DRAFT");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">My surplus</h1>
          <p className="mt-1 text-slate-600">
            Manage everything you have donated{user ? `, ${user.name.split(" ")[0]}` : ""}.
          </p>
        </div>
        <Link to="/donate">
          <Button>
            <Plus className="h-4 w-4" /> New donation
          </Button>
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading && mine.length === 0 ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : mine.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <HandHeart className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">No surplus yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Share your first donation and help your community.
          </p>
          <Link to="/donate" className="mt-4 inline-block">
            <Button>
              <Plus className="h-4 w-4" /> Donate now
            </Button>
          </Link>
        </div>
      ) : (
        <>
          {drafts.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Drafts ({drafts.length})
              </h2>
              <SurplusTable
                items={drafts}
                onEdit={setEditing}
                onPublish={handlePublish}
                onDelete={setConfirmDelete}
                busy={busy}
                resolvePhoto={resolveMockPhoto}
              />
            </section>
          )}

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
              Published & history ({active.length})
            </h2>
            {active.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-500">
                You haven&apos;t published anything yet.
              </p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {active.map((s) => (
                  <SurplusCard key={s.id} surplus={s} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Edit modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Edit "${editing?.title ?? ""}"`}
        size="lg"
      >
        {editing && (
          <SurplusForm
            initial={editing}
            onSaved={() => setEditing(null)}
            saveLabel="Save changes"
            publishLabel="Save & publish"
          />
        )}
      </Modal>

      {/* Delete confirm */}
      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete this surplus?"
        size="sm"
      >
        <p className="text-sm text-slate-600">
          &ldquo;{confirmDelete?.title}&rdquo; will be permanently removed. This cannot be undone.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={busy} onClick={handleDelete}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function SurplusTable({
  items,
  onEdit,
  onPublish,
  onDelete,
  busy,
  resolvePhoto,
}: {
  items: Surplus[];
  onEdit: (s: Surplus) => void;
  onPublish: (s: Surplus) => void;
  onDelete: (s: Surplus) => void;
  busy: boolean;
  resolvePhoto: (u?: string) => string | undefined;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">Surplus</th>
            <th className="hidden px-4 py-3 sm:table-cell">Quantity</th>
            <th className="hidden px-4 py-3 sm:table-cell">Expires</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((s) => (
            <tr key={s.id} className="hover:bg-slate-50/50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {(() => {
                      const url = resolvePhoto(s.photoUrl);
                      return url ? (
                        <img src={url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-lg">🥗</span>
                      );
                    })()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{s.title}</p>
                    <p className="text-xs text-slate-500">{s.categoryName}</p>
                  </div>
                </div>
              </td>
              <td className={cn("hidden px-4 py-3 sm:table-cell")}>{s.quantity}</td>
              <td className="hidden px-4 py-3 text-xs text-slate-500 sm:table-cell">
                {new Date(s.expirationDateTime).toLocaleString()}
              </td>
              <td className="px-4 py-3 text-right">
                <div className="inline-flex items-center gap-1">
                  <Link
                    to={`/surplus/${s.id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                  <button
                    onClick={() => onEdit(s)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onPublish(s)}
                    disabled={busy}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-50"
                    title="Publish"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onDelete(s)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
