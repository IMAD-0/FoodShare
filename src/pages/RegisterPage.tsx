import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Lock, Mail, MapPin, Phone, User as UserIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useAuthStore } from "@/store/authStore";

export default function RegisterPage() {
  const { t } = useTranslation();
  const { register, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    confirmPassword: "",
    accept: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = t("auth.field_required", { field: t("auth.name") });
    if (!form.email.trim()) errs.email = t("auth.field_required", { field: t("auth.email") });
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errs.email = t("auth.invalid_email");
    if (!form.password) errs.password = t("auth.field_required", { field: t("auth.password") });
    else if (form.password.length < 6) errs.password = t("auth.password_too_short");
    if (form.password !== form.confirmPassword) errs.confirmPassword = t("auth.passwords_dont_match");
    if (!form.accept) errs.accept = t("auth.must_accept_terms");
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    if (!validate()) return;
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        address: form.address || undefined,
        password: form.password,
      });
      navigate("/", { replace: true });
    } catch {
      /* error rendered from store */
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {t("auth.register_title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("auth.register_subtitle")}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              label={t("auth.name")}
              type="text"
              placeholder="Jane Doe"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              leftIcon={<UserIcon className="h-4 w-4" />}
              error={fieldErrors.name}
            />
            <Input
              label={t("auth.email")}
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              error={fieldErrors.email}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t("auth.phone")}
                type="tel"
                placeholder="+212 6 12 34 56 78"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                leftIcon={<Phone className="h-4 w-4" />}
              />
              <Input
                label={t("auth.address")}
                type="text"
                placeholder="Casablanca, Morocco"
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                leftIcon={<MapPin className="h-4 w-4" />}
              />
            </div>
            <Input
              label={t("auth.password")}
              type="password"
              placeholder={t("auth.password_too_short")}
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              error={fieldErrors.password}
            />
            <Input
              label={t("auth.confirm_password")}
              type="password"
              placeholder="••••••••"
              value={form.confirmPassword}
              onChange={(e) => set("confirmPassword", e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              error={fieldErrors.confirmPassword}
            />

            <label className="flex items-start gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                checked={form.accept}
                onChange={(e) => set("accept", e.target.checked)}
              />
              <span>
                {t("auth.accept_terms", {
                  terms: t("auth.terms"),
                  privacy: t("auth.privacy"),
                })}
              </span>
            </label>
            {fieldErrors.accept && (
              <p className="-mt-2 text-xs text-red-600">{fieldErrors.accept}</p>
            )}

            <Button type="submit" isLoading={isLoading} fullWidth size="lg">
              {t("auth.signup_button")}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {t("auth.have_account")}{" "}
            <Link
              to="/login"
              className="font-medium text-emerald-700 hover:text-emerald-800"
            >
              {t("nav.login")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
