import { useState } from "react";
import {
  ChefHat,
  Clock,
  Loader2,
  Sparkles,
  Utensils,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/Button";
import { Spinner } from "@/components/Spinner";
import { toast } from "@/components/Toast";
import { cn } from "@/utils/cn";
import type { ShelfLifeEstimate } from "@/types";

interface ShelfLifeAssistantProps {
  foodTitle: string;
  category?: string;
  description?: string;
  /** Called when the user clicks "Apply" so the parent can fill the form. */
  onApply?: (estimate: ShelfLifeEstimate) => void;
}

export function ShelfLifeAssistant({
  foodTitle,
  category,
  description,
  onApply,
}: ShelfLifeAssistantProps) {
  const [estimate, setEstimate] = useState<ShelfLifeEstimate | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (!foodTitle.trim()) {
      toast.error("Enter a food title first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api.aiEstimateShelfLife({
        foodTitle,
        category,
        description,
      });
      setEstimate(res);
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message
          : "AI call failed — check your API key and try again";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-emerald-50 p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">AI shelf-life assistant</h3>
            {estimate && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
                  estimate.source === "gemini"
                    ? "bg-violet-100 text-violet-700"
                    : "bg-slate-200 text-slate-700"
                )}
                title={estimate.source === "gemini" ? "Powered by Google Gemini" : "Local heuristic (no API key set)"}
              >
                {estimate.source}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Get a smart estimate of how long the food will stay fresh.
          </p>
        </div>
      </div>

      <div className="mt-3">
        <Button
          size="sm"
          variant="secondary"
          onClick={run}
          isLoading={busy}
          disabled={!foodTitle.trim()}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {estimate ? "Re-estimate" : "Estimate with AI"}
        </Button>
      </div>

      {error && (
        <p className="mt-3 text-xs text-red-600">{error}</p>
      )}

      {estimate && (
        <div className="mt-4 space-y-3 rounded-xl border border-white/60 bg-white/70 p-3">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-violet-600" />
            <span className="font-semibold text-slate-900">
              {estimate.displayEstimate}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase",
                estimate.confidence === "high"
                  ? "bg-emerald-100 text-emerald-700"
                  : estimate.confidence === "medium"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-slate-200 text-slate-700"
              )}
            >
              {estimate.confidence} confidence
            </span>
          </div>
          {estimate.reasoning && (
            <p className="text-xs text-slate-600">{estimate.reasoning}</p>
          )}
          {estimate.storageTips.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-700">Storage tips</p>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-600">
                {estimate.storageTips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-slate-400" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {onApply && (
            <button
              onClick={() => onApply(estimate)}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Use this estimate to pre-fill the expiration date →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ===========================================================================
//                          RECIPE ASSISTANT
// ===========================================================================

interface RecipesAssistantProps {
  surplusId: number;
  surplusTitle: string;
}

export function RecipesAssistant({ surplusId, surplusTitle }: RecipesAssistantProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<import("@/types").RecipesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setOpen(true);
    setBusy(true);
    setError(null);
    try {
      const res = await api.aiSuggestRecipes({ surplusId, count: 3 });
      setData(res);
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message
          : "AI call failed — check your API key and try again";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
          <ChefHat className="h-5 w-5" />
        </span>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-slate-900">Recipe ideas with AI</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Get three quick recipes that help you use up{" "}
            <span className="font-semibold text-slate-700">{surplusTitle}</span>.
          </p>
        </div>
      </div>

      <div className="mt-3">
        <Button size="sm" onClick={run} isLoading={busy}>
          <Sparkles className="h-4 w-4" />
          {open ? "Refresh ideas" : "Get recipe ideas"}
        </Button>
      </div>

      {open && (
        <div className="mt-4">
          {error && <p className="text-xs text-red-600">{error}</p>}

          {busy && !data && (
            <div className="flex items-center gap-2 rounded-xl border border-white/60 bg-white/70 p-3 text-xs text-slate-500">
              <Spinner className="h-4 w-4" />
              Asking the AI for ideas…
            </div>
          )}

          {data && (
            <>
              <div className="mb-3 flex items-center gap-2 text-xs text-slate-500">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-medium uppercase tracking-wider",
                    data.source === "gemini"
                      ? "bg-violet-100 text-violet-700"
                      : "bg-slate-200 text-slate-700"
                  )}
                >
                  {data.source}
                </span>
                <span>
                  Based on:{" "}
                  {data.ingredients.slice(0, 4).join(", ")}
                  {data.ingredients.length > 4 && ` +${data.ingredients.length - 4} more`}
                </span>
              </div>
              <div className="space-y-3">
                {data.recipes.map((r, i) => (
                  <article
                    key={i}
                    className="rounded-xl border border-white/60 bg-white/80 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900">{r.title}</h4>
                      <span className="flex-shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                        {r.difficulty}
                      </span>
                    </div>
                    {r.description && (
                      <p className="mt-0.5 text-xs text-slate-500">{r.description}</p>
                    )}
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
                      {r.prepTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {r.prepTime}
                        </span>
                      )}
                      {r.servings && (
                        <span className="inline-flex items-center gap-1">
                          <Utensils className="h-3 w-3" /> {r.servings} servings
                        </span>
                      )}
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Ingredients
                        </p>
                        <ul className="mt-1 space-y-0.5 text-xs text-slate-600">
                          {r.ingredients.map((ing, j) => (
                            <li key={j} className="flex items-start gap-1.5">
                              <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-slate-400" />
                              {ing}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Steps
                        </p>
                        <ol className="mt-1 space-y-1 text-xs text-slate-600">
                          {r.steps.map((step, j) => (
                            <li key={j} className="flex items-start gap-1.5">
                              <span className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-700">
                                {j + 1}
                              </span>
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
