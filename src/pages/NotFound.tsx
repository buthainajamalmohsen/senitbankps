import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Home, ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import pibLogo from "@/assets/pib-logo.jpg";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gradient-mesh px-6 py-12 text-center" dir={i18n.language === "en" ? "ltr" : "rtl"}>
      <div className="w-full max-w-md space-y-8">
        {/* Brand */}
        <div className="flex flex-col items-center gap-3">
          <img src={pibLogo} alt="PIB" className="h-14 w-14 rounded-2xl object-contain ring-2 ring-primary/20" />
          <h1 className="text-xl font-black">
            Senti<span className="text-secondary">Bank</span>
          </h1>
        </div>

        {/* 404 */}
        <div className="space-y-4">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            <span className="gradient-text text-7xl font-black tracking-tight" data-numeric>404</span>
          </div>
          <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-primary/10">
            <Compass className="h-7 w-7 text-primary" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold">{t("notFound.title")}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("notFound.desc")}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => navigate("/")}>
            <Home className="h-4 w-4" aria-hidden="true" />
            {t("notFound.home")}
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 ltr:-scale-x-100" aria-hidden="true" />
            {t("notFound.goBack")}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
