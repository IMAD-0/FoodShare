import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { Input } from "@/components/Input";
import { Select } from "@/components/Select";
import { SurplusCard } from "@/components/SurplusCard";
import { MapView } from "@/components/MapView";
import { Spinner } from "@/components/Spinner";
import { api } from "@/lib/api";
import { useSurplusStore } from "@/store/surplusStore";
import { useUserLocation } from "@/hooks/useUserLocation";
import { haversineKm, formatDistance } from "@/lib/geo";
import type { Surplus, SurplusSearchParams } from "@/types";
import { cn } from "@/utils/cn";

type View = "list" | "map";

const RADIUS_PRESETS = [
  { value: 0, label: "Anywhere" },
  { value: 1, label: "1 km" },
  { value: 3, label: "3 km" },
  { value: 5, label: "5 km" },
  { value: 10, label: "10 km" },
  { value: 25, label: "25 km" },
];

const FRESHNESS_PRESETS = [
  { value: 0, label: "Any expiry" },
  { value: 6, label: "Within 6h" },
  { value: 12, label: "Within 12h" },
  { value: 24, label: "Within 24h" },
  { value: 48, label: "Within 2 days" },
  { value: 168, label: "Within a week" },
];

export default function DiscoverPage() {
  const { t } = useTranslation();
  const categories = useSurplusStore((s) => s.categories);
  const loadCategories = useSurplusStore((s) => s.loadCategories);

  const [items, setItems] = useState<Surplus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [radius, setRadius] = useState(0);       // 0 = no filter
  const [expiresWithin, setExpiresWithin] = useState(0);

  // UI state
  const [view, setView] = useState<View>("list");
  const [showFilters, setShowFilters] = useState(false);
  const { location, loading: locLoading, error: locError, request: requestLocation } = useUserLocation(false);

  useEffect(() => {
    if (categories.length === 0) loadCategories();
  }, [categories.length, loadCategories]);

  // Refetch whenever a filter changes
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params: SurplusSearchParams = {
          categoryId: categoryId || undefined,
          q: q || undefined,
          expiresWithin: expiresWithin || undefined,
        };
        if (radius > 0 && location) {
          params.lat = location.lat;
          params.lng = location.lng;
          params.radius = radius;
        }
        const data = await api.listSurplus(params);
        if (!ctrl.signal.aborted) setItems(data);
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [q, categoryId, radius, expiresWithin, location]);

  // Compute distance for each item (so we can display it in the list view)
  const itemsWithDistance = useMemo(() => {
    if (!location) return items.map((s) => ({ ...s, _distance: undefined }));
    return items.map((s) => ({
      ...s,
      _distance: haversineKm(location.lat, location.lng, s.latitude, s.longitude),
    }));
  }, [items, location]);

  const activeFilters =
    (categoryId ? 1 : 0) +
    (q ? 1 : 0) +
    (radius > 0 ? 1 : 0) +
    (expiresWithin > 0 ? 1 : 0);

  const clearFilters = () => {
    setQ("");
    setCategoryId("");
    setRadius(0);
    setExpiresWithin(0);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            {t("discover.title")}
          </h1>
          <p className="mt-1 text-slate-600">
            {t("discover.subtitle")}
          </p>
        </div>

        {/* View toggle */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setView("list")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              view === "list" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-100"
            )}
          >
            <Sparkles className="h-4 w-4" /> {t("discover.list_view")}
          </button>
          <button
            onClick={() => setView("map")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              view === "map" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-100"
            )}
          >
            <MapIcon className="h-4 w-4" /> {t("discover.map_view")}
          </button>
        </div>
      </div>

      {/* Search + filter toggle */}
      <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              placeholder={t("discover.search_placeholder")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50",
              showFilters && "bg-slate-50"
            )}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t("common.filters")}
            {activeFilters > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-xs font-semibold text-white">
                {activeFilters}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label="Category"
              placeholder="All categories"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="Max distance"
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              options={RADIUS_PRESETS.map((r) => ({ value: r.value, label: r.label }))}
              hint={!location ? "Set a location to enable" : undefined}
              disabled={!location}
            />
            <Select
              label="Freshness"
              value={expiresWithin}
              onChange={(e) => setExpiresWithin(Number(e.target.value))}
              options={FRESHNESS_PRESETS.map((f) => ({ value: f.value, label: f.label }))}
            />
            <div className="flex flex-col">
              <label className="mb-1.5 text-sm font-medium text-slate-700">Your location</label>
              {location ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="truncate">
                    {location.lat.toFixed(3)}, {location.lng.toFixed(3)}
                  </span>
                  <button
                    onClick={requestLocation}
                    disabled={locLoading}
                    className="ml-auto inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900"
                  >
                    {locLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Refresh"}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={requestLocation}
                  disabled={locLoading}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {locLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Navigation className="h-4 w-4" />
                  )}
                  Use my location
                </button>
              )}
              {locError && <p className="mt-1 text-xs text-red-600">{locError}</p>}
            </div>

            {activeFilters > 0 && (
              <div className="sm:col-span-2 lg:col-span-4">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" /> {t("common.clear_filters")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        view === "list" ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : (
          <div className="flex h-[70vh] items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <Spinner />
          </div>
        )
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : itemsWithDistance.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            {t("discover.no_results_title")}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {t("discover.no_results_text")}
          </p>
        </div>
      ) : view === "list" ? (
        <>
          <p className="mb-3 text-sm text-slate-500">
            {itemsWithDistance.length}{" "}
            {itemsWithDistance.length === 1 ? t("common.result") : t("common.results")}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {itemsWithDistance.map((s) => (
              <SurplusListItem key={s.id} surplus={s} />
            ))}
          </div>
        </>
      ) : (
        <MapView
          items={itemsWithDistance}
          userLocation={location}
          height="70vh"
        />
      )}
    </div>
  );
}

/**
 * Card variant of `SurplusCard` that additionally displays the distance
 * when location-based filtering is active.
 */
function SurplusListItem({ surplus }: { surplus: Surplus & { _distance?: number } }) {
  const distance = formatDistance(surplus._distance);
  return (
    <div className="relative">
      <SurplusCard surplus={surplus} />
      {distance && (
        <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur">
          <MapPin className="h-3 w-3 text-emerald-600" />
          {distance}
        </span>
      )}
    </div>
  );
}
