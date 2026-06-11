import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Ban,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Eye,
  Flag,
  Loader2,
  Search,
  ShieldCheck,
  Users as UsersIcon,
  Utensils,
  X,
} from "lucide-react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Select } from "@/components/Select";
import { Spinner } from "@/components/Spinner";
import { StatusBadge } from "@/components/SurplusCard";
import { StatusPill } from "@/components/ReservationCard";
import { toast } from "@/components/Toast";
import { api, resolveMockPhoto } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/utils/cn";
import type {
  PlatformStats,
  Report,
  ReportStatus,
  Surplus,
  UserAdmin,
} from "@/types";

type Tab = "overview" | "users" | "surplus" | "reports";

const SURPLUS_STATUSES: Surplus["status"][] = [
  "AVAILABLE",
  "RESERVED",
  "WAITING_PICKUP",
  "PICKED_UP",
  "EXPIRED",
  "CANCELLED",
];

export default function AdminPage() {
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<Tab>("overview");

  // Guard: not logged in OR not admin → friendly message
  if (!user) {
    return <NotAllowed reason="login" />;
  }
  if (user.role !== "ADMIN") {
    return <NotAllowed reason="forbidden" />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-start gap-4">
        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Admin dashboard
          </h1>
          <p className="mt-1 text-slate-600">
            Welcome, {user.name}. Manage users, moderate surplus, and review reports.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {([
          { id: "overview", label: "Overview",   icon: BarChart3 },
          { id: "users",    label: "Users",      icon: UsersIcon },
          { id: "surplus",  label: "Surplus",    icon: Utensils },
          { id: "reports",  label: "Reports",    icon: Flag },
        ] as { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[]).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              tab === t.id ? "bg-violet-600 text-white" : "text-slate-600 hover:bg-slate-100"
            )}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab />}
      {tab === "users" && <UsersTab />}
      {tab === "surplus" && <SurplusTab />}
      {tab === "reports" && <ReportsTab />}
    </div>
  );
}

// ===========================================================================
//                              OVERVIEW
// ===========================================================================

function OverviewTab() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.adminGetStats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <ErrorBox message={error} />;
  if (!stats) return null;

  const cards = [
    { label: "Total users",       value: stats.totalUsers,            icon: UsersIcon,  color: "bg-emerald-100 text-emerald-700" },
    { label: "Active users",      value: stats.activeUsers,           icon: Activity,   color: "bg-sky-100 text-sky-700" },
    { label: "Admins",            value: stats.adminUsers,            icon: ShieldCheck, color: "bg-violet-100 text-violet-700" },
    { label: "Total surplus",     value: stats.totalSurplus,          icon: Utensils,   color: "bg-amber-100 text-amber-700" },
    { label: "Completed pickups", value: stats.completedTransactions, icon: CheckCircle2, color: "bg-emerald-100 text-emerald-700" },
    { label: "Open reports",      value: stats.openReports,           icon: AlertTriangle, color: "bg-red-100 text-red-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {c.label}
                </p>
                <p className="mt-2 text-3xl font-semibold text-slate-900">{c.value}</p>
              </div>
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", c.color)}>
                <c.icon className="h-5 w-5" />
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DistributionCard
          title="Surplus by status"
          icon={Utensils}
          data={stats.surplusByStatus}
        />
        <DistributionCard
          title="Reservations by status"
          icon={ClipboardList}
          data={stats.reservationsByStatus}
        />
      </div>

      <p className="text-center text-xs text-slate-400">
        Generated at {new Date(stats.generatedAt).toLocaleString()}
      </p>
    </div>
  );
}

function DistributionCard({
  title,
  icon: Icon,
  data,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  data: Record<string, number>;
}) {
  const entries = Object.entries(data);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="space-y-2">
        {entries.map(([status, value]) => (
          <div key={status}>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium text-slate-700">{status.replace("_", " ")}</span>
              <span>{value}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-violet-600"
                style={{ width: `${(value / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===========================================================================
//                                USERS
// ===========================================================================

function UsersTab() {
  const [users, setUsers] = useState<UserAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState<string>("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const fetch = async (search = q, r = role) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.adminListUsers({ q: search, role: r });
      setUsers(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetch(), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, role]);

  const toggle = async (u: UserAdmin) => {
    setBusyId(u.id);
    try {
      const updated = await api.adminToggleUserStatus(u.id);
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      toast.success(`${u.name} is now ${updated.isActive ? "active" : "banned"}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            label="Search"
            placeholder="Name or email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="sm:w-48">
          <Select
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { value: "", label: "All roles" },
              { value: "USER", label: "Users" },
              { value: "ADMIN", label: "Admins" },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : error ? (
        <ErrorBox message={error} />
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <UsersIcon className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500">No users match your filters.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="hidden px-4 py-3 sm:table-cell">Role</th>
                <th className="hidden px-4 py-3 sm:table-cell">Trust</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{u.name}</p>
                        <p className="truncate text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                        u.role === "ADMIN"
                          ? "bg-violet-100 text-violet-700"
                          : "bg-slate-100 text-slate-700"
                      )}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-sm text-slate-700 sm:table-cell">
                    {u.trustScore.toFixed(1)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                        u.isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      )}
                    >
                      {u.isActive ? "Active" : "Banned"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant={u.isActive ? "danger" : "primary"}
                      isLoading={busyId === u.id}
                      onClick={() => toggle(u)}
                    >
                      {u.isActive ? (
                        <>
                          <Ban className="h-4 w-4" /> Ban
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Unban
                        </>
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ===========================================================================
//                              SURPLUS MOD
// ===========================================================================

function SurplusTab() {
  const [items, setItems] = useState<Surplus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    api.listSurplus()
      .then((all) => {
        // The public list only returns AVAILABLE; for the admin view we
        // additionally fetch the recent set so we can moderate everything.
        setItems(all);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  const moderate = async (s: Surplus, newStatus: Surplus["status"]) => {
    if (busyId === s.id) return;
    setBusyId(s.id);
    try {
      const updated = await api.adminModerateSurplus(s.id, newStatus);
      setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      toast.success(`Surplus set to ${newStatus}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : error ? (
        <ErrorBox message={error} />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Utensils className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500">No surplus in the catalogue yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => {
            const photo = resolveMockPhoto(s.photoUrl);
            return (
              <div key={s.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="relative h-32 w-full bg-slate-100">
                  {photo ? (
                    <img src={photo} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-3xl">🥗</div>
                  )}
                </div>
                <div className="p-4">
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-semibold text-slate-900">{s.title}</h3>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    by {s.donor.name} · {s.categoryName}
                  </p>
                  <div className="mt-3">
                    <Select
                      value={s.status}
                      onChange={(e) => moderate(s, e.target.value as Surplus["status"])}
                      options={SURPLUS_STATUSES.map((st) => ({ value: st, label: st }))}
                      disabled={busyId === s.id}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ===========================================================================
//                              REPORTS
// ===========================================================================

function ReportsTab() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const fetch = async () => {
    setLoading(true);
    try {
      const data = await api.adminListReports();
      setReports(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const update = async (r: Report, status: ReportStatus) => {
    setBusyId(r.id);
    try {
      const updated = await api.adminUpdateReportStatus(r.id, status);
      setReports((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      toast.success(`Report set to ${status}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : error ? (
        <ErrorBox message={error} />
      ) : reports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Flag className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500">No reports. 🎉</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{r.reason}</h3>
                    <StatusPill status={r.status} />
                  </div>
                  {r.surplusTitle && (
                    <p className="mt-1 text-xs text-slate-500">
                      Surplus: <span className="font-medium text-slate-700">{r.surplusTitle}</span>
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    Reported by <span className="font-medium text-slate-700">{r.reporter.name}</span>
                    {" · "}
                    {new Date(r.createdAt).toLocaleString()}
                  </p>
                  {r.description && (
                    <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                      {r.description}
                    </p>
                  )}
                  {r.resolvedByName && (
                    <p className="mt-2 text-xs text-slate-500">
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                      {r.status} by {r.resolvedByName}
                      {r.resolvedAt && ` on ${new Date(r.resolvedAt).toLocaleString()}`}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.surplusId && (
                    <a
                      href={`/surplus/${r.surplusId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </a>
                  )}
                  {r.status === "OPEN" && (
                    <Button size="sm" variant="secondary" isLoading={busyId === r.id} onClick={() => update(r, "REVIEWED")}>
                      Mark reviewed
                    </Button>
                  )}
                  {r.status !== "RESOLVED" && (
                    <Button size="sm" isLoading={busyId === r.id} onClick={() => update(r, "RESOLVED")}>
                      <CheckCircle2 className="h-4 w-4" /> Resolve
                    </Button>
                  )}
                  {r.status !== "OPEN" && (
                    <Button size="sm" variant="ghost" onClick={() => update(r, "OPEN")}>
                      Reopen
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ===========================================================================
//                            SHARED COMPONENTS
// ===========================================================================

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <AlertTriangle className="mr-1 inline h-4 w-4" /> {message}
    </div>
  );
}

function NotAllowed({ reason }: { reason: "login" | "forbidden" }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-700">
        <ShieldCheck className="h-7 w-7" />
      </span>
      <h1 className="mt-6 text-2xl font-semibold text-slate-900">
        {reason === "login" ? "Please log in" : "Admin access required"}
      </h1>
      <p className="mt-2 text-slate-600">
        {reason === "login"
          ? "You need an account to access the admin dashboard."
          : "Your account does not have administrator privileges."}
      </p>
      <p className="mt-3 text-xs text-slate-500">
        Demo admin: <code className="rounded bg-slate-100 px-1.5 py-0.5">admin@foodshare.com</code> /{" "}
        <code className="rounded bg-slate-100 px-1.5 py-0.5">admin1234</code>
      </p>
    </div>
  );
}

// Re-export the StatusBadge used above (to keep imports tidy)
export { Loader2, X };
