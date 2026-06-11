import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useAuthStore } from "@/store/authStore";

export default function LoginPage() {
  const { t } = useTranslation();
  const { login, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from
    ?.pathname ?? "/";

  const [email, setEmail] = useState("demo@foodshare.com");
  const [password, setPassword] = useState("demo1234");
  const [showPwd, setShowPwd] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) errs.email = t("auth.field_required", { field: t("auth.email") });
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = t("auth.invalid_email");
    if (!password) errs.password = t("auth.field_required", { field: t("auth.password") });
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    if (!validate()) return;
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch {
      /* error rendered from store */
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {t("auth.login_title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("auth.login_subtitle")}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              label={t("auth.email")}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              error={fieldErrors.email}
            />
            <div>
              <Input
                label={t("auth.password")}
                type={showPwd ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
                error={fieldErrors.password}
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
              >
                {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPwd ? t("auth.hide_password") : t("auth.show_password")}
              </button>
            </div>

            <Button type="submit" isLoading={isLoading} fullWidth size="lg">
              {t("auth.login_button")}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {t("auth.no_account")}{" "}
            <Link
              to="/register"
              className="font-medium text-emerald-700 hover:text-emerald-800"
            >
              {t("nav.signup")}
            </Link>
          </p>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">
          {t("common.demo_credentials", { button: t("auth.login_button") })}
        </p>
      </div>
    </div>
  );
}
