import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import pibLogo from "@/assets/pib-logo.jpg";

interface LegalSection {
  heading: string;
  body: string;
}

interface LegalPageProps {
  translationKey: string;
  icon: LucideIcon;
}

export function LegalPage({ translationKey, icon: Icon }: LegalPageProps) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language !== "en";

  const sections = t(`${translationKey}.sections`, { returnObjects: true }) as LegalSection[];

  return (
    <div className="min-h-screen gradient-mesh" dir={isRtl ? "rtl" : "ltr"}>
      <header className="border-b border-border/60 glass">
        <div className="container mx-auto flex h-20 items-center justify-between px-6">
          <button onClick={() => navigate("/")} className="flex items-center gap-3">
            <img src={pibLogo} alt={t("common.bankName")} className="h-11 w-11 rounded-xl object-contain ring-1 ring-border" />
            <h1 className="text-lg font-black tracking-tight">
              Senti<span className="text-secondary">Bank</span>
            </h1>
          </button>
          <Button variant="ghost" className="gap-2" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 ltr:-scale-x-100" aria-hidden="true" />
            {t("legal.back")}
          </Button>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-6 py-16">
        <div className="mb-10 flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-3xl font-black tracking-tight">{t(`${translationKey}.title`)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t(`${translationKey}.updated`)}</p>
          </div>
        </div>

        <p className="mb-10 text-base leading-relaxed text-muted-foreground text-balance">
          {t(`${translationKey}.intro`)}
        </p>

        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.heading} className="card-elevated rounded-2xl p-6">
              <h3 className="mb-2 text-lg font-bold">{section.heading}</h3>
              <p className="leading-relaxed text-muted-foreground">{section.body}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
