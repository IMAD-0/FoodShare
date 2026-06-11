import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-7xl font-bold text-emerald-600">404</p>
      <h1 className="mt-4 text-3xl font-semibold text-slate-900">
        {t("errors.not_found")}
      </h1>
      <Link to="/" className="mt-6">
        <Button>{t("common.back")}</Button>
      </Link>
    </div>
  );
}
