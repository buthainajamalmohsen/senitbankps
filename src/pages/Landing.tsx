import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    ShieldCheck,
    MessageSquare,
    BrainCircuit,
    BarChart3,
    ChevronLeft,
    ArrowLeft,
    CheckCircle2,
    Mic,
    Image as ImageIcon,
    Bell,
    Sparkles,
    ClipboardCheck,
    Users,
    GitBranch,
    Languages,
    Phone,
    Mail,
    MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import pibLogo from "@/assets/pib-logo.jpg";

export default function Landing() {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language !== "en";

    return (
        <div
            className="min-h-screen scroll-smooth gradient-mesh font-sans text-foreground selection:bg-primary/20 selection:text-primary"
            dir={isRtl ? "rtl" : "ltr"}
        >
            {/* ── Header ── */}
            <header className="fixed top-0 inset-x-0 z-50 glass border-b border-border/60">
                <div className="container mx-auto flex h-20 items-center justify-between px-6">
                    <a href="#top" className="flex items-center gap-3">
                        <img src={pibLogo} alt={t("common.bankName")} className="h-11 w-11 rounded-xl object-contain ring-1 ring-border" />
                        <div className="text-start">
                            <h1 className="text-lg font-black tracking-tight">
                                Senti<span className="text-secondary">Bank</span>
                            </h1>
                            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">{t("landing.brandTagline")}</p>
                        </div>
                    </a>

                    <nav className="hidden items-center gap-9 text-sm font-medium text-muted-foreground md:flex">
                        <a href="#features" className="transition-colors hover:text-primary">{t("landing.navFeatures")}</a>
                        <a href="#pipeline" className="transition-colors hover:text-primary">{t("landing.navPipeline")}</a>
                        <a href="#roles" className="transition-colors hover:text-primary">{t("landing.navRoles")}</a>
                        <a href="#contact" className="transition-colors hover:text-primary">{t("landing.navContact")}</a>
                    </nav>

                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <Button
                            variant="ghost"
                            size="sm"
                            className="group/lang gap-1.5 px-2.5"
                            onClick={() => i18n.changeLanguage(isRtl ? "en" : "ar")}
                            aria-label={t("language.toggle")}
                            title={t("language.toggle")}
                        >
                            <Languages className="h-5 w-5 text-muted-foreground group-hover/lang:text-primary transition-colors" />
                            <span className="text-xs font-bold text-muted-foreground group-hover/lang:text-primary transition-colors">
                                {isRtl ? "EN" : "ع"}
                            </span>
                        </Button>
                        <Button
                            variant="ghost"
                            className="hidden text-muted-foreground hover:text-foreground sm:inline-flex"
                            onClick={() => navigate("/auth")}
                        >
                            {t("common.login")}
                        </Button>
                        <Button
                            className="gap-2 bg-primary text-primary-foreground shadow-[0_4px_14px_hsl(var(--primary)/0.35)] hover:bg-primary/90 hover:-translate-y-0.5 transition-all"
                            onClick={() => navigate("/auth")}
                        >
                            {t("common.getStarted")}
                            <ArrowLeft className="h-4 w-4 ltr:-scale-x-100" aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            </header>

            {/* ── Hero ── */}
            <section id="top" className="overflow-hidden pb-20 pt-40">
                <div className="container mx-auto grid items-center gap-12 px-6 md:grid-cols-2">
                    <div className="animate-fade-in space-y-8">
                        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            <span>{t("landing.certified")}</span>
                        </div>

                        <h2 className="text-4xl font-black leading-[1.15] tracking-tight text-balance sm:text-5xl lg:text-6xl">
                            {t("landing.heroTitle1")}
                            <br />
                            <span className="gradient-text">{t("landing.heroTitle2")}</span>
                        </h2>

                        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-balance">
                            {t("landing.heroDesc")}
                        </p>

                        <div className="flex flex-wrap gap-4 pt-2">
                            <Button
                                size="lg"
                                className="h-14 gap-2 bg-primary px-8 text-lg text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.4)] transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                                onClick={() => navigate("/auth")}
                            >
                                {t("landing.ctaDashboard")}
                                <ArrowLeft className="h-5 w-5 ltr:-scale-x-100" aria-hidden="true" />
                            </Button>
                            <Button
                                size="lg"
                                variant="outline"
                                className="h-14 border-border px-8 text-lg hover:border-primary/40 hover:bg-primary/5"
                                onClick={() => document.getElementById("pipeline")?.scrollIntoView({ behavior: "smooth" })}
                            >
                                {t("landing.ctaHow")}
                            </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-6 border-t border-border pt-8" data-numeric>
                            {[
                                { value: "3", label: t("landing.stat1") },
                                { value: "24/7", label: t("landing.stat2") },
                                { value: "10", label: t("landing.stat3") },
                            ].map((s) => (
                                <div key={s.label}>
                                    <p className="text-3xl font-black tracking-tight">{s.value}</p>
                                    <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Live conversation preview */}
                    <div className="relative animate-fade-in" style={{ animationDelay: "0.15s" }}>
                        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
                        <div className="pointer-events-none absolute -bottom-16 -left-16 h-72 w-72 rounded-full bg-secondary/15 blur-3xl" />

                        <div className="card-elevated relative overflow-hidden rounded-3xl p-4 shadow-elevated">
                            <div className="space-y-4 rounded-2xl bg-muted/40 p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-primary font-bold text-primary-foreground">
                                            SM
                                        </div>
                                        <div className="text-start">
                                            <p className="text-sm font-bold">Samer M.</p>
                                            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                <MessageSquare className="h-3 w-3" aria-hidden="true" /> {t("landing.previewCustomer")}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="sentiment-negative rounded-full px-2.5 py-1 text-[10px] font-bold">
                                        {t("landing.previewAngry")}
                                    </span>
                                </div>

                                <div className="rounded-2xl border border-border bg-card p-3 text-sm leading-relaxed text-card-foreground shadow-sm">
                                    {t("landing.previewMessage")}
                                </div>

                                <div className="pt-1">
                                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                                        <span className="text-muted-foreground">{t("landing.previewSentiment")}</span>
                                        <span className="font-bold text-negative" data-numeric>{t("landing.previewNegative")}</span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                        <div className="h-full rounded-full gradient-danger" style={{ width: "88%" }} />
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 pt-1">
                                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                                        {t("landing.previewCategory")}
                                    </span>
                                    <span className="rounded-full bg-secondary/15 px-2.5 py-1 text-[10px] font-bold text-secondary-foreground">
                                        AraBERT
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-bold">
                                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-2.5 text-center text-primary">
                                        {t("landing.previewTransfer")}
                                    </div>
                                    <div className="rounded-xl gradient-primary p-2.5 text-center text-primary-foreground">
                                        {t("landing.previewSmartReply")}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Pipeline ── */}
            <section id="pipeline" className="scroll-mt-24 border-y border-border/60 bg-card/40 py-24">
                <div className="container mx-auto px-6">
                    <SectionHeader eyebrow={t("landing.pipelineEyebrow")} title={t("landing.pipelineTitle")} desc={t("landing.pipelineDesc")} />

                    <div className="mt-14 grid gap-4 md:grid-cols-4">
                        <PipelineStep step="1" icon={<MessageSquare className="h-6 w-6" />} title={t("landing.step1Title")} desc={t("landing.step1Desc")} />
                        <PipelineStep step="2" icon={<Languages className="h-6 w-6" />} title={t("landing.step2Title")} desc={t("landing.step2Desc")} />
                        <PipelineStep step="3" icon={<BrainCircuit className="h-6 w-6" />} title={t("landing.step3Title")} desc={t("landing.step3Desc")} />
                        <PipelineStep step="4" icon={<BarChart3 className="h-6 w-6" />} title={t("landing.step4Title")} desc={t("landing.step4Desc")} last />
                    </div>
                </div>
            </section>

            {/* ── Features ── */}
            <section id="features" className="scroll-mt-24 py-24">
                <div className="container mx-auto px-6">
                    <SectionHeader eyebrow={t("landing.featuresEyebrow")} title={t("landing.featuresTitle")} desc={t("landing.featuresDesc")} />

                    <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        <FeatureCard icon={<BrainCircuit className="h-6 w-6" />} title={t("landing.f1Title")} desc={t("landing.f1Desc")} />
                        <FeatureCard icon={<Mic className="h-6 w-6" />} title={t("landing.f2Title")} desc={t("landing.f2Desc")} />
                        <FeatureCard icon={<ImageIcon className="h-6 w-6" />} title={t("landing.f3Title")} desc={t("landing.f3Desc")} />
                        <FeatureCard icon={<Bell className="h-6 w-6" />} title={t("landing.f4Title")} desc={t("landing.f4Desc")} />
                        <FeatureCard icon={<Sparkles className="h-6 w-6" />} title={t("landing.f5Title")} desc={t("landing.f5Desc")} />
                        <FeatureCard icon={<ClipboardCheck className="h-6 w-6" />} title={t("landing.f6Title")} desc={t("landing.f6Desc")} />
                        <FeatureCard icon={<GitBranch className="h-6 w-6" />} title={t("landing.f7Title")} desc={t("landing.f7Desc")} />
                        <FeatureCard icon={<BarChart3 className="h-6 w-6" />} title={t("landing.f8Title")} desc={t("landing.f8Desc")} />
                        <FeatureCard icon={<ShieldCheck className="h-6 w-6" />} title={t("landing.f9Title")} desc={t("landing.f9Desc")} />
                    </div>
                </div>
            </section>

            {/* ── Roles ── */}
            <section id="roles" className="scroll-mt-24 border-t border-border/60 bg-card/40 py-24">
                <div className="container mx-auto px-6">
                    <SectionHeader eyebrow={t("landing.rolesEyebrow")} title={t("landing.rolesTitle")} desc={t("landing.rolesDesc")} />

                    <div className="mt-14 grid gap-6 md:grid-cols-3">
                        <RoleCard
                            title={t("landing.roleEmployee")}
                            desc={t("landing.roleEmployeeDesc")}
                            points={[t("landing.roleEmployeeP1"), t("landing.roleEmployeeP2"), t("landing.roleEmployeeP3")]}
                        />
                        <RoleCard
                            title={t("landing.roleManager")}
                            desc={t("landing.roleManagerDesc")}
                            points={[t("landing.roleManagerP1"), t("landing.roleManagerP2"), t("landing.roleManagerP3")]}
                            highlight
                            badge={t("landing.mostUsed")}
                        />
                        <RoleCard
                            title={t("landing.roleAdmin")}
                            desc={t("landing.roleAdminDesc")}
                            points={[t("landing.roleAdminP1"), t("landing.roleAdminP2"), t("landing.roleAdminP3")]}
                        />
                    </div>
                </div>
            </section>

            {/* ── About ── */}
            <section id="about" className="scroll-mt-24 py-24">
                <div className="container mx-auto px-6">
                    <div className="hero-banner relative overflow-hidden rounded-[2.5rem] p-10 text-primary-foreground shadow-elevated lg:p-16">
                        <div
                            className="pointer-events-none absolute inset-0 opacity-[0.06]"
                            style={{ backgroundImage: "radial-gradient(hsl(0 0% 100%) 1px, transparent 1px)", backgroundSize: "26px 26px" }}
                        />
                        <div className="relative z-10 grid items-center gap-12 md:grid-cols-2">
                            <div className="space-y-6">
                                <h3 className="text-3xl font-black leading-tight lg:text-4xl">
                                    {t("landing.aboutTitle1")}
                                    <br />
                                    <span className="text-secondary">{t("landing.aboutBank")}</span>
                                </h3>
                                <p className="max-w-md text-lg leading-relaxed text-primary-foreground/70">
                                    {t("landing.aboutDesc")}
                                </p>
                                <ul className="space-y-3 pt-2">
                                    {[t("landing.aboutP1"), t("landing.aboutP2"), t("landing.aboutP3")].map((tx) => (
                                        <li key={tx} className="flex items-start gap-3">
                                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
                                            <span className="text-primary-foreground/85">{tx}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="flex justify-center">
                                <div className="flex h-60 w-60 items-center justify-center rounded-full border-8 border-secondary/20 animate-rotate-slow">
                                    <div className="flex h-44 w-44 items-center justify-center rounded-full border-8 border-secondary/40">
                                        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-secondary shadow-glow-gold">
                                            <BrainCircuit className="h-14 w-14 text-secondary-foreground" aria-hidden="true" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── CTA ── */}
            <section className="pb-24">
                <div className="container mx-auto px-6">
                    <div className="card-elevated flex flex-col items-center gap-6 rounded-3xl p-10 text-center lg:p-14">
                        <Users className="h-10 w-10 text-primary" aria-hidden="true" />
                        <h3 className="text-2xl font-black lg:text-3xl">{t("landing.ctaTitle")}</h3>
                        <p className="max-w-xl text-muted-foreground">{t("landing.ctaDesc")}</p>
                        <Button
                            size="lg"
                            className="h-14 gap-2 bg-primary px-10 text-lg text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.4)] transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                            onClick={() => navigate("/auth")}
                        >
                            {t("common.getStarted")}
                            <ArrowLeft className="h-5 w-5 ltr:-scale-x-100" aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            </section>

            {/* ── Contact ── */}
            <section id="contact" className="scroll-mt-24 border-t border-border/60 bg-card/40 py-20">
                <div className="container mx-auto px-6">
                    <div className="grid gap-10 text-start md:grid-cols-3">
                        <ContactBlock icon={<Phone className="h-5 w-5" />} title={t("landing.contactCall")} lines={[t("landing.contactPhone"), t("landing.contactEmail")]} />
                        <ContactBlock icon={<MapPin className="h-5 w-5" />} title={t("landing.contactHQ")} lines={[t("landing.contactAddr1"), t("landing.contactAddr2")]} />
                        <div className="space-y-4">
                            <h4 className="flex items-center gap-2 text-lg font-bold">
                                <Mail className="h-5 w-5 text-primary" aria-hidden="true" /> {t("landing.linksTitle")}
                            </h4>
                            <div className="flex flex-col gap-2 text-sm">
                                <a href="#features" className="text-primary transition-colors hover:text-primary/80 hover:underline">{t("landing.navFeatures")}</a>
                                <a href="#roles" className="text-primary transition-colors hover:text-primary/80 hover:underline">{t("landing.navRoles")}</a>
                                <button onClick={() => navigate("/auth")} className="text-start text-primary transition-colors hover:text-primary/80 hover:underline">
                                    {t("common.login")}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Footer ── */}
            <footer className="sidebar-gradient py-10 text-sidebar-foreground">
                <div className="container mx-auto flex flex-col items-center justify-between gap-6 px-6 md:flex-row">
                    <div className="flex items-center gap-3">
                        <img src={pibLogo} alt={t("common.bankName")} className="h-9 w-9 rounded-lg object-contain ring-1 ring-white/10" />
                        <p className="font-bold">{t("landing.footerName")}</p>
                    </div>
                    <p className="text-sm text-sidebar-foreground/60">{t("landing.footerCopyright")}</p>
                </div>
            </footer>
        </div>
    );
}

/* ── Sub-components ── */

function SectionHeader({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) {
    return (
        <div className="mx-auto max-w-2xl space-y-3 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
            <h3 className="text-3xl font-black tracking-tight text-balance">{title}</h3>
            <p className="leading-relaxed text-muted-foreground text-balance">{desc}</p>
        </div>
    );
}

function PipelineStep({
    step,
    icon,
    title,
    desc,
    last,
}: {
    step: string;
    icon: React.ReactNode;
    title: string;
    desc: string;
    last?: boolean;
}) {
    return (
        <div className="card-elevated card-hover relative rounded-2xl p-6">
            {!last && (
                <ChevronLeft className="absolute -left-5 top-1/2 hidden h-6 w-6 -translate-y-1/2 text-border md:block ltr:-scale-x-100 ltr:-right-5 ltr:left-auto" aria-hidden="true" />
            )}
            <div className="mb-4 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</div>
                <span className="text-4xl font-black text-muted-foreground/20" data-numeric>{step}</span>
            </div>
            <h4 className="mb-2 text-lg font-bold">{title}</h4>
            <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
        </div>
    );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
    return (
        <div className="card-elevated card-hover group rounded-2xl p-7">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                {icon}
            </div>
            <h4 className="mb-2 text-lg font-bold">{title}</h4>
            <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
        </div>
    );
}

function RoleCard({
    title,
    desc,
    points,
    highlight,
    badge,
}: {
    title: string;
    desc: string;
    points: string[];
    highlight?: boolean;
    badge?: string;
}) {
    return (
        <div
            className={
                highlight
                    ? "relative rounded-2xl gradient-primary p-7 text-primary-foreground shadow-elevated"
                    : "card-elevated card-hover rounded-2xl p-7"
            }
        >
            {highlight && badge && (
                <span className="absolute -top-3 end-6 rounded-full bg-secondary px-3 py-1 text-[10px] font-bold text-secondary-foreground shadow-sm">
                    {badge}
                </span>
            )}
            <h4 className="mb-2 text-xl font-black">{title}</h4>
            <p className={highlight ? "mb-5 text-sm leading-relaxed text-primary-foreground/80" : "mb-5 text-sm leading-relaxed text-muted-foreground"}>
                {desc}
            </p>
            <ul className="space-y-2.5">
                {points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm">
                        <CheckCircle2 className={highlight ? "mt-0.5 h-4 w-4 shrink-0 text-secondary" : "mt-0.5 h-4 w-4 shrink-0 text-primary"} aria-hidden="true" />
                        <span>{p}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function ContactBlock({ icon, title, lines }: { icon: React.ReactNode; title: string; lines: string[] }) {
    return (
        <div className="space-y-4">
            <h4 className="flex items-center gap-2 text-lg font-bold">
                <span className="text-primary">{icon}</span> {title}
            </h4>
            {lines.map((l) => (
                <p key={l} className="text-sm text-muted-foreground">{l}</p>
            ))}
        </div>
    );
}
