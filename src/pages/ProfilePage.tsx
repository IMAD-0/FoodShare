import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  Check,
  Edit3,
  HandHeart,
  Mail,
  MapPin,
  Phone,
  Save,
  Settings,
  Star,
  User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { LanguageSelector } from "@/components/LanguageSelector";
import { StatusBadge } from "@/components/SurplusCard";
import { StatusPill } from "@/components/ReservationCard";
import { toast } from "@/components/Toast";
import { useAuthStore } from "@/store/authStore";
import { useSurplusStore } from "@/store/surplusStore";
import { useReservationStore } from "@/store/reservationStore";
import { cn } from "@/utils/cn";
import type { Reservation, Surplus } from "@/types";

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, updateProfile } = useAuthStore();
  const { mine, loadMine } = useSurplusStore();
  const { mine: myReservations, loadMine: loadReservations } = useReservationStore();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    avatarUrl: "",
  });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name ?? "",
        phone: user.phone ?? "",
        address: user.address ?? "",
        avatarUrl: user.avatarUrl ?? "",
      });
    }
    void loadMine();
    void loadReservations();
  }, [user, loadMine, loadReservations]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-700">
          <UserIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-6 text-2xl font-semibold text-slate-900">
          {t("profile.not_found")}
        </h1>
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleSave = async () => {
    setBusy(true);
    try {
      // Backend integration would call PUT /api/auth/profile
      // For now we update the local store directly
      updateProfile({
        name: form.name,
        phone: form.phone || undefined,
        address: form.address || undefined,
        avatarUrl: form.avatarUrl || undefined,
      });
      // Also persist to localStorage mock so it survives reload
      const raw = localStorage.getItem("foodshare_mock_users");
      if (raw) {
        const users = JSON.parse(raw) as { id: number; name: string; phone?: string; address?: string; avatarUrl?: string }[];
        const idx = users.findIndex((u) => u.id === user.id);
        if (idx !== -1) {
          users[idx] = {
            ...users[idx],
            name: form.name,
            phone: form.phone || undefined,
            address: form.address || undefined,
            avatarUrl: form.avatarUrl || undefined,
          };
          localStorage.setItem("foodshare_mock_users", JSON.stringify(users));
        }
      }
      setEditing(false);
      toast.success(t("profile.saved"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errors.generic"));
    } finally {
      setBusy(false);
    }
  };

  // Stats
  const donatedCount = mine.length;
  const reservedCount = myReservations.length;
  const completedCount = myReservations.filter(
    (r) => r.status === "COMPLETED"
  ).length;

  // Recent activity: last 5 events (mix of surplus + reservations)
  const recentSurplus: Surplus[] = mine.slice(0, 3);
  const recentReservations: Reservation[] = myReservations.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        {t("profile.title")}
      </h1>

      {/* Profile header */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-24 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-24 w-24 rounded-2xl border-4 border-white object-cover shadow"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-emerald-100 text-2xl font-semibold text-emerald-700 shadow">
                  {initials || <UserIcon className="h-8 w-8" />}
                </div>
              )}
              <div className="pb-2">
                <h2 className="text-xl font-semibold text-slate-900">{user.name}</h2>
                <p className="flex items-center gap-1 text-sm text-slate-500">
                  <Mail className="h-3.5 w-3.5" /> {user.email}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                  <Calendar className="h-3 w-3" />
                  {t("profile.stats.trust_score")}: <strong className="text-slate-700">
                    {user.trustScore.toFixed(1)}
                  </strong>
                  <span className="mx-1">·</span>
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                </p>
              </div>
            </div>

            <div className="pb-2">
              {!editing ? (
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  <Edit3 className="h-4 w-4" /> {t("common.edit")}
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setEditing(false)}>
                    {t("common.cancel")}
                  </Button>
                  <Button onClick={handleSave} isLoading={busy}>
                    <Save className="h-4 w-4" /> {t("common.save")}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left column: personal info + preferences */}
        <div className="space-y-6 lg:col-span-2">
          {/* Personal info */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              {t("profile.personal_info")}
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label={t("profile.form.name")}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={!editing}
                leftIcon={<UserIcon className="h-4 w-4" />}
              />
              <Input
                label={t("profile.form.email")}
                value={user.email}
                disabled
                leftIcon={<Mail className="h-4 w-4" />}
              />
              <Input
                label={t("profile.form.phone")}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                disabled={!editing}
                leftIcon={<Phone className="h-4 w-4" />}
                placeholder="+212 6 12 34 56 78"
              />
              <Input
                label={t("profile.form.address")}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                disabled={!editing}
                leftIcon={<MapPin className="h-4 w-4" />}
                placeholder="Casablanca, Morocco"
              />
              <Input
                label={t("profile.form.avatar")}
                value={form.avatarUrl}
                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                disabled={!editing}
                className="sm:col-span-2"
                placeholder="https://…"
              />
            </div>
          </section>

          {/* Stats */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              {t("profile.stats.title")}
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                icon={<HandHeart className="h-5 w-5" />}
                value={donatedCount}
                label={t("profile.stats.donated")}
                color="bg-emerald-100 text-emerald-700"
              />
              <StatCard
                icon={<Check className="h-5 w-5" />}
                value={reservedCount}
                label={t("profile.stats.reserved")}
                color="bg-sky-100 text-sky-700"
              />
              <StatCard
                icon={<Check className="h-5 w-5" />}
                value={completedCount}
                label={t("profile.stats.completed")}
                color="bg-violet-100 text-violet-700"
              />
              <StatCard
                icon={<Star className="h-5 w-5" />}
                value={user.trustScore.toFixed(1)}
                label={t("profile.stats.trust_score")}
                color="bg-amber-100 text-amber-700"
              />
            </div>
          </section>

          {/* Activity */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              {t("profile.activity.title")}
            </h3>
            {recentSurplus.length === 0 && recentReservations.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                {t("profile.activity.empty")}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {recentSurplus.map((s) => (
                  <ActivityRow
                    key={"s" + s.id}
                    href={`/surplus/${s.id}`}
                    title={s.title}
                    meta={`${s.quantity} · ${s.categoryName ?? ""}`}
                    right={<StatusBadge status={s.status} />}
                  />
                ))}
                {recentReservations.map((r) => (
                  <ActivityRow
                    key={"r" + r.id}
                    href={`/reservations`}
                    title={r.surplus.title}
                    meta={t("nav.reservations")}
                    right={<StatusPill status={r.status} />}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right column: preferences */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Settings className="h-4 w-4" />
              </span>
              <h3 className="text-base font-semibold text-slate-900">
                {t("profile.preferences.title")}
              </h3>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  {t("profile.preferences.language")}
                </label>
                <LanguageSelector variant="page" align="left" />
                <p className="mt-1.5 text-xs text-slate-500">
                  {t("profile.preferences.language_help")}
                </p>
              </div>
            </div>
          </section>

          {user.role === "ADMIN" && (
            <section className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-emerald-50 p-6">
              <h3 className="text-sm font-semibold text-slate-900">
                {t("nav.admin")}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {t("admin.subtitle", { name: user.name })}
              </p>
              <Link
                to="/admin"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                {t("nav.admin")} →
              </Link>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
//                           Helper components
// ===========================================================================

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: React.ReactNode;
  value: number | string;
  label: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-center gap-2">
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", color)}>
          {icon}
        </span>
        <p className="text-2xl font-semibold text-slate-900">{value}</p>
      </div>
      <p className="mt-1.5 text-xs text-slate-500">{label}</p>
    </div>
  );
}

function ActivityRow({
  href,
  title,
  meta,
  right,
}: {
  href: string;
  title: string;
  meta: string;
  right: React.ReactNode;
}) {
  return (
    <Link
      to={href}
      className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2.5 transition-colors hover:bg-slate-50"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{title}</p>
        <p className="truncate text-xs text-slate-500">{meta}</p>
      </div>
      {right}
    </Link>
  );
}

// Link is used inside the ActivityRow helper below
import { Link } from "react-router-dom";
void cn;
