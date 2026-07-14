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
          <a
            href="#"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t("footer.privacy")}
          </a>
          <Separator orientation="vertical" className="h-4" />
          <a
            href="#"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t("footer.terms")}
          </a>
          <Separator orientation="vertical" className="h-4" />
          <a
            href="#"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t("footer.support")}
          </a>
        </div>
      </div>
    </footer>
  );
}
