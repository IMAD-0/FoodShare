import { useTranslation } from "react-i18next";

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600">
                <svg
                  className="h-4 w-4 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 2v4" />
                  <path d="M5 8a7 7 0 0 1 14 0v3a7 7 0 0 1-14 0z" />
                  <path d="M7 14v6" />
                  <path d="M17 14v6" />
                  <path d="M9 20h6" />
                </svg>
              </span>
              <span className="text-base font-semibold text-slate-900">
                {t("app.name")}
              </span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-slate-500">
              {t("footer.tagline")}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{t("footer.product")}</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>{t("footer.discover")}</li>
              <li>{t("footer.donate")}</li>
              <li>{t("footer.reservations")}</li>
              <li>{t("footer.trust")}</li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{t("footer.company")}</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>{t("footer.about")}</li>
              <li>{t("footer.contact")}</li>
              <li>{t("footer.privacy")}</li>
              <li>{t("footer.terms")}</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 md:flex-row">
          <p>{t("footer.copyright")}</p>
          <p>{t("footer.built_with")}</p>
        </div>
      </div>
    </footer>
  );
}
