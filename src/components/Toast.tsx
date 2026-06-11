import { create } from "zustand";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/utils/cn";

type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastState {
  items: ToastItem[];
  push: (kind: ToastKind, message: string) => void;
  remove: (id: number) => void;
}

let counter = 0;

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (kind, message) => {
    counter += 1;
    const id = counter;
    set((s) => ({ items: [...s.items, { id, kind, message }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((t) => t.id !== id) })), 4000);
  },
  remove: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}));

export const toast = {
  success: (m: string) => useToastStore.getState().push("success", m),
  error:   (m: string) => useToastStore.getState().push("error", m),
  info:    (m: string) => useToastStore.getState().push("info", m),
};

const iconMap = {
  success: CheckCircle2,
  error:   XCircle,
  info:    Info,
};
const colorMap = {
  success: "bg-emerald-50 border-emerald-200 text-emerald-800",
  error:   "bg-red-50 border-red-200 text-red-800",
  info:    "bg-sky-50 border-sky-200 text-sky-800",
};

export function Toaster() {
  const items = useToastStore((s) => s.items);
  return (
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2">
      {items.map((t) => (
        <Toast key={t.id} item={t} />
      ))}
    </div>
  );
}

function Toast({ item }: { item: ToastItem }) {
  const remove = useToastStore((s) => s.remove);
  const Icon = iconMap[item.kind];
  useEffect(() => () => remove(item.id), [item.id, remove]);
  return (
    <div
      className={cn(
        "fs-toast pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg",
        colorMap[item.kind]
      )}
    >
      <Icon className="h-5 w-5 flex-shrink-0" />
      <p className="flex-1 text-sm font-medium">{item.message}</p>
      <button
        onClick={() => remove(item.id)}
        className="rounded p-0.5 hover:bg-black/5"
        aria-label="Dismiss"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
