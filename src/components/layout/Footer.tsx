import { Link } from "react-router-dom";
import { Separator } from "@/components/ui/separator";
import { useTranslation } from "react-i18next";

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border bg-background px-6 py-4">
      <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
        {/* Copyright */}
        <div className="text-center md:text-right">
          <p className="text-sm text-foreground">
            {t("footer.copyright")}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("footer.poweredBy")}{" "}
            <span className="font-medium text-primary">Connexease</span>
          </p>
        </div>

        {/* Links */}
        <div className="flex items-center gap-2 text-sm">
          <Link
            to="/privacy"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t("footer.privacy")}
          </Link>
          <Separator orientation="vertical" className="h-4" />
          <Link
            to="/terms"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t("footer.terms")}
          </Link>
          <Separator orientation="vertical" className="h-4" />
          <Link
            to="/support"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t("footer.support")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
