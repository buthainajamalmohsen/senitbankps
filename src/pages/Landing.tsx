import { useNavigate } from "react-router-dom";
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

    return (
        <div
            className="min-h-screen scroll-smooth gradient-mesh font-sans text-foreground selection:bg-primary/20 selection:text-primary"
            dir="rtl"
        >
            {/* ── Header ── */}
            <header className="fixed top-0 inset-x-0 z-50 glass border-b border-border/60">
                <div className="container mx-auto flex h-20 items-center justify-between px-6">
                    <a href="#top" className="flex items-center gap-3">
                        <img src={pibLogo} alt="شعار البنك الإسلامي الفلسطيني" className="h-11 w-11 rounded-xl object-contain ring-1 ring-border" />
                        <div className="text-right">
                            <h1 className="text-lg font-black tracking-tight">
                                Senti<span className="text-secondary">Bank</span>
                            </h1>
                            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Intelligent Banking Support</p>
                        </div>
                    </a>

                    <nav className="hidden items-center gap-9 text-sm font-medium text-muted-foreground md:flex">
                        <a href="#features" className="transition-colors hover:text-primary">المميزات</a>
                        <a href="#pipeline" className="transition-colors hover:text-primary">كيف يعمل</a>
                        <a href="#roles" className="transition-colors hover:text-primary">الصلاحيات</a>
                        <a href="#contact" className="transition-colors hover:text-primary">تواصل معنا</a>
                    </nav>

                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <Button
                            variant="ghost"
                            className="hidden text-muted-foreground hover:text-foreground sm:inline-flex"
                            onClick={() => navigate("/auth")}
                        >
                            تسجيل الدخول
                        </Button>
                        <Button
                            className="gap-2 bg-primary text-primary-foreground shadow-[0_4px_14px_hsl(var(--primary)/0.35)] hover:bg-primary/90 hover:-translate-y-0.5 transition-all"
                            onClick={() => navigate("/auth")}
                        >
                            ابدأ الآن
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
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
                            <span>منصة معتمدة للبنك الإسلامي الفلسطيني</span>
                        </div>

                        <h2 className="text-4xl font-black leading-[1.15] tracking-tight text-balance sm:text-5xl lg:text-6xl">
                            راقب رضا عملائك
                            <br />
                            <span className="gradient-text">بالذكاء الاصطناعي لحظة بلحظة</span>
                        </h2>

                        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-balance">
                            SentiBank يحلّل كل رسالة واتساب — نصية أو صوتية أو صورة — باستخدام ثلاثة نماذج ذكاء اصطناعي متخصصة
                            باللهجة الفلسطينية، ويكتشف العملاء غير الراضين فوراً ليتدخّل فريقك في الوقت المناسب.
                        </p>

                        <div className="flex flex-wrap gap-4 pt-2">
                            <Button
                                size="lg"
                                className="h-14 gap-2 bg-primary px-8 text-lg text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.4)] transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                                onClick={() => navigate("/auth")}
                            >
                                دخول لوحة التحكم
                                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                            </Button>
                            <Button
                                size="lg"
                                variant="outline"
                                className="h-14 border-border px-8 text-lg hover:border-primary/40 hover:bg-primary/5"
                                onClick={() => document.getElementById("pipeline")?.scrollIntoView({ behavior: "smooth" })}
                            >
                                كيف يعمل النظام؟
                            </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-6 border-t border-border pt-8" data-numeric>
                            {[
                                { value: "3", label: "نماذج ذكاء اصطناعي" },
                                { value: "24/7", label: "مراقبة فورية" },
                                { value: "10", label: "معايير للتقييم الآلي" },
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
                                            س م
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-bold">سامر محمد</p>
                                            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                <MessageSquare className="h-3 w-3" aria-hidden="true" /> عميل PIB · واتساب
                                            </p>
                                        </div>
                                    </div>
                                    <span className="sentiment-negative rounded-full px-2.5 py-1 text-[10px] font-bold">
                                        حالة غاضبة
                                    </span>
                                </div>

                                <div className="rounded-2xl rounded-tr-sm border border-border bg-card p-3 text-sm leading-relaxed text-card-foreground shadow-sm">
                                    «واجهت مشكلة في تفعيل بطاقتي من يومين وما حدا رد عليّ!»
                                </div>

                                <div className="pt-1">
                                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                                        <span className="text-muted-foreground">تحليل المشاعر (CAMeL-BERT)</span>
                                        <span className="font-bold text-negative" data-numeric>88% سلبي</span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                        <div className="h-full rounded-full gradient-danger" style={{ width: "88%" }} />
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 pt-1">
                                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                                        التصنيف: بطاقات
                                    </span>
                                    <span className="rounded-full bg-secondary/15 px-2.5 py-1 text-[10px] font-bold text-secondary-foreground">
                                        AraBERT
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-bold">
                                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-2.5 text-center text-primary">
                                        تحويل لمشرف
                                    </div>
                                    <div className="rounded-xl gradient-primary p-2.5 text-center text-primary-foreground">
                                        رد ذكي مقترح
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Pipeline / How it works ── */}
            <section id="pipeline" className="scroll-mt-24 border-y border-border/60 bg-card/40 py-24">
                <div className="container mx-auto px-6">
                    <SectionHeader
                        eyebrow="خط المعالجة"
                        title="من رسالة العميل إلى قرار المشرف"
                        desc="كل رسالة واردة من واتساب تمرّ عبر مسار موحّد: يتم التقاطها، تحويل الصوت والصور إلى نص، ثم تحليلها بنموذجين متخصصين قبل عرضها على لوحة التحكم لحظياً."
                    />

                    <div className="mt-14 grid gap-4 md:grid-cols-4">
                        <PipelineStep
                            step="1"
                            icon={<MessageSquare className="h-6 w-6" />}
                            title="استقبال واتساب"
                            desc="ربط مباشر مع Meta WhatsApp Cloud API يلتقط كل رسالة نصية وصوتية وصورة."
                        />
                        <PipelineStep
                            step="2"
                            icon={<Languages className="h-6 w-6" />}
                            title="تحويل الوسائط"
                            desc="Gemini 2.0 يفرّغ المذكرات الصوتية ويستخرج نص الصور (OCR) باللهجة الفلسطينية."
                        />
                        <PipelineStep
                            step="3"
                            icon={<BrainCircuit className="h-6 w-6" />}
                            title="تحليل مزدوج"
                            desc="AraBERT يصنّف الفئة المصرفية، وCAMeL-BERT يحدّد المشاعر: إيجابي / محايد / سلبي."
                        />
                        <PipelineStep
                            step="4"
                            icon={<BarChart3 className="h-6 w-6" />}
                            title="لوحة لحظية"
                            desc="تُحفظ النتيجة وتظهر فوراً على اللوحة، مع تنبيه للمشرفين عند أي حالة سلبية أو احتيال."
                            last
                        />
                    </div>
                </div>
            </section>

            {/* ── Features ── */}
            <section id="features" className="scroll-mt-24 py-24">
                <div className="container mx-auto px-6">
                    <SectionHeader
                        eyebrow="القدرات"
                        title="مميزات تجعل SentiBank فريداً"
                        desc="نظام متكامل يجمع بين تحليل اللغة العربية، معالجة الوسائط المتعددة، والتنبيهات الفورية داخل بيئة واحدة آمنة."
                    />

                    <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        <FeatureCard
                            icon={<BrainCircuit className="h-6 w-6" />}
                            title="ثلاثة نماذج ذكاء اصطناعي"
                            desc="AraBERT للتصنيف المصرفي، CAMeL-BERT لتحليل المشاعر بالعامية الفلسطينية، وGemini 2.0 للوسائط والتوليد."
                        />
                        <FeatureCard
                            icon={<Mic className="h-6 w-6" />}
                            title="تحليل صوتي"
                            desc="تفريغ المذكرات الصوتية إلى نص عربي تلقائياً، ثم تمريرها عبر نفس مسار التحليل مثل الرسائل النصية."
                        />
                        <FeatureCard
                            icon={<ImageIcon className="h-6 w-6" />}
                            title="قراءة الصور (OCR)"
                            desc="استخراج النص من لقطات الشاشة وإيصالات المعاملات لفهم شكاوى العملاء المصوّرة."
                        />
                        <FeatureCard
                            icon={<Bell className="h-6 w-6" />}
                            title="تنبيهات لحظية"
                            desc="بثّ فوري عبر Supabase Realtime للمشرفين عند رصد مشاعر سلبية أو مؤشرات احتيال."
                        />
                        <FeatureCard
                            icon={<Sparkles className="h-6 w-6" />}
                            title="ردود مقترحة"
                            desc="ثلاثة اقتراحات جاهزة للإرسال باللهجة الفلسطينية بناءً على آخر خمس رسائل في المحادثة."
                        />
                        <FeatureCard
                            icon={<ClipboardCheck className="h-6 w-6" />}
                            title="تقييم آلي للأداء"
                            desc="بنقرة واحدة يحلّل الذكاء الاصطناعي جودة المحادثة ويمنح درجة من 10 مع نقاط القوة والتحسين."
                        />
                        <FeatureCard
                            icon={<GitBranch className="h-6 w-6" />}
                            title="توزيع متوازن للمحادثات"
                            desc="إسناد المحادثات الجديدة تلقائياً للموظف المتاح صاحب أقل عبء عمل مفتوح."
                        />
                        <FeatureCard
                            icon={<BarChart3 className="h-6 w-6" />}
                            title="لوحة تحليلات"
                            desc="رسوم بيانية لاتجاهات المشاعر، أداء القنوات، ساعات الذروة، وأداء الموظفين تتحدّث دون إعادة تحميل."
                        />
                        <FeatureCard
                            icon={<ShieldCheck className="h-6 w-6" />}
                            title="خصوصية مصرفية"
                            desc="نموذج AraBERT مُستضاف محلياً لدى البنك، مع مصادقة JWT وأمان على مستوى الصفوف (RLS)."
                        />
                    </div>
                </div>
            </section>

            {/* ── Roles ── */}
            <section id="roles" className="scroll-mt-24 border-t border-border/60 bg-card/40 py-24">
                <div className="container mx-auto px-6">
                    <SectionHeader
                        eyebrow="التحكم بالصلاحيات"
                        title="صلاحيات مبنية على الدور"
                        desc="ثلاثة مستويات وصول مدعومة بمصادقة Supabase وأمان الصفوف، لضمان أن يرى كل مستخدم ما يخصّه فقط."
                    />

                    <div className="mt-14 grid gap-6 md:grid-cols-3">
                        <RoleCard
                            title="الموظف"
                            desc="يعرض ويردّ على المحادثات المسندة إليه فقط، ويستخدم الردود المقترحة."
                            points={["المحادثات الخاصة به", "الردود الذكية المقترحة", "ملفه الشخصي وأداؤه"]}
                        />
                        <RoleCard
                            title="المدير"
                            desc="يطّلع على تحليلات القسم بالكامل، ويقيّم المحادثات، ويعيد إسنادها أو يصعّدها."
                            points={["تحليلات القسم", "التقييم الآلي للمحادثات", "إعادة الإسناد والتصعيد"]}
                            highlight
                        />
                        <RoleCard
                            title="المسؤول"
                            desc="تحكّم كامل بإدارة المستخدمين، إعدادات النظام، النماذج، وقواعد التنبيه."
                            points={["إدارة المستخدمين والأدوار", "إعدادات النظام والنماذج", "قواعد التنبيهات"]}
                        />
                    </div>
                </div>
            </section>

            {/* ── About / Commitment ── */}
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
                                    حلول رقمية تليق بمكانة
                                    <br />
                                    <span className="text-secondary">البنك الإسلامي الفلسطيني</span>
                                </h3>
                                <p className="max-w-md text-lg leading-relaxed text-primary-foreground/70">
                                    التزامنا هو توفير أحدث تقنيات الذكاء الاصطناعي لضمان أن يحصل كل عميل على الاهتمام الذي يستحقه
                                    في أسرع وقت ممكن.
                                </p>
                                <ul className="space-y-3 pt-2">
                                    {[
                                        "تشفير وحماية بيانات على مستوى الصفوف (RLS).",
                                        "تقارير جودة مؤتمتة بالكامل عبر الذكاء الاصطناعي.",
                                        "نموذج مصرفي مُدرّب على بيانات واتساب حقيقية للبنك.",
                                    ].map((t) => (
                                        <li key={t} className="flex items-start gap-3">
                                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
                                            <span className="text-primary-foreground/85">{t}</span>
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
                        <h3 className="text-2xl font-black lg:text-3xl">جاهز لتحويل خدمة عملائك؟</h3>
                        <p className="max-w-xl text-muted-foreground">
                            انضم إلى فريق SentiBank وابدأ بمراقبة رضا العملاء واتخاذ القرار المبني على البيانات في الوقت الفعلي.
                        </p>
                        <Button
                            size="lg"
                            className="h-14 gap-2 bg-primary px-10 text-lg text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.4)] transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                            onClick={() => navigate("/auth")}
                        >
                            ابدأ الآن
                            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            </section>

            {/* ── Contact ── */}
            <section id="contact" className="scroll-mt-24 border-t border-border/60 bg-card/40 py-20">
                <div className="container mx-auto px-6">
                    <div className="grid gap-10 text-right md:grid-cols-3">
                        <ContactBlock icon={<Phone className="h-5 w-5" />} title="اتصل بنا" lines={["هاتف: 970597992340+", "البريد: info@pib.ps"]} />
                        <ContactBlock icon={<MapPin className="h-5 w-5" />} title="المقر الرئيسي" lines={["شارع القدس، أبو ديس", "القدس، فلسطين"]} />
                        <div className="space-y-4">
                            <h4 className="flex items-center gap-2 text-lg font-bold">
                                <Mail className="h-5 w-5 text-primary" aria-hidden="true" /> روابط هامة
                            </h4>
                            <div className="flex flex-col gap-2 text-sm">
                                <a href="#features" className="text-primary transition-colors hover:text-primary/80 hover:underline">المميزات</a>
                                <a href="#roles" className="text-primary transition-colors hover:text-primary/80 hover:underline">الصلاحيات</a>
                                <button onClick={() => navigate("/auth")} className="text-right text-primary transition-colors hover:text-primary/80 hover:underline">
                                    تسجيل الدخول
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
                        <img src={pibLogo} alt="شعار PIB" className="h-9 w-9 rounded-lg object-contain ring-1 ring-white/10" />
                        <p className="font-bold">نظام SentiBank لإدارة الجودة</p>
                    </div>
                    <p className="text-sm text-sidebar-foreground/60">مشروع معتمد للبنك الإسلامي الفلسطيني &copy; 2026</p>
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
                <ChevronLeft className="absolute -left-5 top-1/2 hidden h-6 w-6 -translate-y-1/2 text-border md:block" aria-hidden="true" />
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
}: {
    title: string;
    desc: string;
    points: string[];
    highlight?: boolean;
}) {
    return (
        <div
            className={
                highlight
                    ? "relative rounded-2xl gradient-primary p-7 text-primary-foreground shadow-elevated"
                    : "card-elevated card-hover rounded-2xl p-7"
            }
        >
            {highlight && (
                <span className="absolute -top-3 right-6 rounded-full bg-secondary px-3 py-1 text-[10px] font-bold text-secondary-foreground shadow-sm">
                    الأكثر استخداماً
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
