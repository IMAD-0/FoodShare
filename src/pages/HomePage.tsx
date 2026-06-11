import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  HandHeart,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  Wheat,
} from "lucide-react";
import { Button } from "@/components/Button";
import { SurplusCard } from "@/components/SurplusCard";
import { useAuthStore } from "@/store/authStore";
import { useSurplusStore } from "@/store/surplusStore";

const stats = [
  { labelKey: "home.stats_meals",  value: "12,480+" },
  { labelKey: "home.stats_donors", value: "1,205" },
  { labelKey: "home.stats_cities", value: "24" },
  { labelKey: "home.stats_trust",  value: "4.8 / 5" },
];

const steps = [
  {
    icon: HandHeart,
    titleKey: "home.step1_title",
    textKey:  "home.step1_text",
  },
  {
    icon: MapPin,
    titleKey: "home.step2_title",
    textKey:  "home.step2_text",
  },
  {
    icon: ShieldCheck,
    titleKey: "home.step3_title",
    textKey:  "home.step3_text",
  },
];

const features = [
  {
    icon: Sparkles,
    titleKey: "home.feature1_title",
    textKey:  "home.feature1_text",
  },
  {
    icon: Wheat,
    titleKey: "home.feature2_title",
    textKey:  "home.feature2_text",
  },
  {
    icon: Users,
    titleKey: "home.feature3_title",
    textKey:  "home.feature3_text",
  },
];

export default function HomePage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuthStore();
  const { recent, loadRecent, loadCategories } = useSurplusStore();

  useEffect(() => {
    loadRecent();
    loadCategories();
  }, [loadRecent, loadCategories]);

  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-br from-emerald-50 via-white to-teal-50"
        />
        <div
          aria-hidden
          className="absolute -top-24 -right-24 -z-10 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-24 -left-24 -z-10 h-96 w-96 rounded-full bg-teal-200/40 blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-xs font-medium text-emerald-700 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                {t("home.hero_eyebrow")}
              </span>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                {t("home.hero_title_1")}{" "}
                <br />
                <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  {t("home.hero_title_2")}
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-slate-600">
                {t("home.hero_subtitle")}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {isAuthenticated ? (
                  <>
                    <Link to="/donate">
                      <Button size="lg">
                        {t("home.cta_donate")}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link to="/discover">
                      <Button size="lg" variant="secondary">
                        {t("home.cta_discover")}
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register">
                      <Button size="lg">
                        {t("home.cta_get_started")}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link to="/login">
                      <Button size="lg" variant="secondary">
                        {t("home.cta_have_account")}
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Hero decoration */}
            <div className="relative">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <HandHeart className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Bakery surplus
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      20 bread loaves · Casablanca
                    </p>
                    <span className="mt-3 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      Available
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Wheat className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Fresh vegetables
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      5 kg · expires in 2 days
                    </p>
                    <span className="mt-3 inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                      Reserved
                    </span>
                  </div>
                </div>
                <div className="mt-8 space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Restaurant meal
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      12 portions · Rabat
                    </p>
                    <span className="mt-3 inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
                      Picked up
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      AI estimate
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Shelf life: 36 hours
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.labelKey} className="text-center">
                <p className="text-2xl font-semibold text-slate-900 sm:text-3xl">
                  {s.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{t(s.labelKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent surplus */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              {t("home.recent_title")}
            </h2>
            <p className="mt-2 text-slate-600">
              {t("home.recent_subtitle")}
            </p>
          </div>
          <Link to="/discover" className="hidden sm:block">
            <Button variant="secondary" size="sm">
              {t("common.view_all")} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
            <p className="mt-3 text-sm text-slate-500">{t("home.loading_recent")}</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recent.slice(0, 6).map((s) => (
              <SurplusCard key={s.id} surplus={s} />
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              {t("home.how_title")}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-600">
              {t("home.how_subtitle")}
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <div
                key={s.titleKey}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  {t("home.step_label", { n: i + 1 })}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  {t(s.titleKey)}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{t(s.textKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
            {t("home.features_title")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-600">
            {t("home.features_subtitle")}
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.titleKey}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                {t(f.titleKey)}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{t(f.textKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 p-8 text-white sm:p-12">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("home.final_title")}
            </h2>
            <p className="mt-3 text-emerald-50">{t("home.final_subtitle")}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link to="/register">
                <Button
                  size="lg"
                  className="bg-white !text-emerald-700 hover:!bg-emerald-50"
                >
                  {t("home.cta_create")}
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  size="lg"
                  variant="ghost"
                  className="!text-white hover:!bg-white/10"
                >
                  {t("home.cta_signin")}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
