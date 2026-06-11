import { useNavigate } from "react-router-dom";
import { HandHeart } from "lucide-react";
import { SurplusForm } from "@/components/SurplusForm";

export default function DonatePage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-start gap-4">
        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <HandHeart className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Donate surplus food
          </h1>
          <p className="mt-1 text-slate-600">
            Share what you have. Save it as a draft and publish when you&apos;re ready.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <SurplusForm onSaved={(s) => navigate(`/surplus/${s.id}`)} />
      </div>
    </div>
  );
}
