import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, CheckCircle, Mail, Lock, User, Brain, BarChart3, MessageSquare, Shield, Eye, EyeOff } from "lucide-react";
import pibLogo from "@/assets/pib-logo-official.jpg";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const emailSchema = z.string()
  .email("البريد الإلكتروني غير صالح")
  .refine(e => e.toLowerCase().endsWith('@pib.ps'), {
    message: "يجب أن يكون بريدك من نطاق @pib.ps فقط"
  });
const passwordSchema = z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل");
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const features = [
  { icon: Brain,        label: "ذكاء اصطناعي متقدم",     desc: "تحليل المشاعر بنماذج AraBERT و CAMeL-BERT" },
  { icon: MessageSquare, label: "واتساب مباشر",            desc: "تكامل مع WhatsApp Cloud API في الوقت الفعلي"  },
  { icon: BarChart3,    label: "تحليلات معمّقة",           desc: "لوحة بيانات شاملة لأداء الفريق"              },
  { icon: Shield,       label: "أمان مؤسسي",              desc: "صلاحيات متعددة المستويات ومراقبة الاحتيال"    },
];

export default function Auth() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signIn, signUp } = useAuth();

  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [showLoginPw, setShowLoginPw]   = useState(false);
  const [showSignupPw, setShowSignupPw] = useState(false);

  const [loginEmail, setLoginEmail]       = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [signupEmail, setSignupEmail]         = useState("");
  const [signupPassword, setSignupPassword]   = useState("");
  const [signupFullName, setSignupFullName]   = useState("");

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!user || authLoading) return;
    if (!profile) return; // انتظار تحميل الـ profile
    if (profile.status === 'pending') navigate("/pending-approval");
    else if (profile.status === 'rejected') setError("تم رفض طلب تسجيلك. تواصل مع المسؤول لمزيد من المعلومات.");
    else navigate("/admin");
  }, [user, authLoading, profile, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      emailSchema.parse(loginEmail);
      passwordSchema.parse(loginPassword);
    } catch (err) {
      if (err instanceof z.ZodError) { setError(err.errors[0].message); return; }
    }
    setIsLoading(true);
    const { error } = await signIn(loginEmail, loginPassword);
    setIsLoading(false);
    if (error) {
      if (error.message.includes("Invalid login credentials")) setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      else if (error.message.includes("Email not confirmed")) setError("يرجى تأكيد بريدك الإلكتروني أولاً");
      else setError(error.message);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!signupFullName.trim()) { setError("يرجى إدخال الاسم الكامل"); return; }
    try {
      emailSchema.parse(signupEmail);
      passwordSchema.parse(signupPassword);
    } catch (err) {
      if (err instanceof z.ZodError) { setError(err.errors[0].message); return; }
    }
    setIsLoading(true);
    const { error } = await signUp(signupEmail, signupPassword, signupFullName);
    if (error) {
      setIsLoading(false);
      setError(error.message.includes("already registered") ? "هذا البريد الإلكتروني مسجل بالفعل" : error.message);
    } else {
      // إشعار المسؤول (silent — لا نوقف التسجيل لو تعطّل)
      fetch(`${API_URL}/api/admin/notify-registration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: signupFullName, email: signupEmail })
      }).catch(() => {});
      setIsLoading(false);
      setSuccess("تم إرسال طلبك! سيقوم المسؤول بمراجعته والرد عليك قريباً.");
      setSignupEmail(""); setSignupPassword(""); setSignupFullName("");
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="h-16 w-16 rounded-full border-4 border-primary/20 animate-spin border-t-primary" />
            <img src={pibLogo} alt="PIB" className="absolute inset-0 m-auto h-8 w-8 object-contain" />
          </div>
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen" dir="rtl">

      {/* ── LEFT PANEL: Branding (hidden on mobile) ── */}
      <div className="relative hidden lg:flex lg:w-[55%] xl:w-[58%] flex-col overflow-hidden animated-gradient">

        {/* Decorative orbs */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-[-10%] right-[-5%] h-[450px] w-[450px] rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(circle, hsl(148,80%,40%) 0%, transparent 70%)" }} />
          <div className="absolute bottom-[-10%] left-[-8%] h-[380px] w-[380px] rounded-full opacity-25 blur-3xl"
            style={{ background: "radial-gradient(circle, hsl(38,80%,55%) 0%, transparent 70%)" }} />
          <div className="absolute top-[45%] left-[20%] h-[280px] w-[280px] rounded-full opacity-15 blur-3xl"
            style={{ background: "radial-gradient(circle, hsl(160,90%,40%) 0%, transparent 70%)" }} />
        </div>

        {/* Geometric pattern overlay */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative flex flex-1 flex-col justify-between p-10 xl:p-14 z-10">

          {/* Logo + brand name */}
          <div className={cn(
            "flex items-center gap-4 transition-all duration-700",
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}>
            <div className="relative">
              <div className="h-16 w-16 rounded-2xl bg-white/10 backdrop-blur-sm ring-1 ring-white/20 flex items-center justify-center shadow-[0_8px_32px_hsl(0,0%,0%/0.3)]">
                <img src={pibLogo} alt="PIB Logo" className="h-12 w-12 object-contain" />
              </div>
              <div className="absolute -bottom-1 -left-1 h-5 w-5 rounded-full bg-amber-400 flex items-center justify-center shadow-[0_0_12px_hsl(38,80%,60%)]">
                <Brain className="h-2.5 w-2.5 text-amber-900" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-wide">
                Senti<span className="text-amber-400">Bank</span>
              </h1>
              <p className="text-sm text-white/60">Palestine Islamic Bank · نظام الذكاء الاصطناعي</p>
            </div>
          </div>

          {/* Hero text */}
          <div className="space-y-6">
            <div className={cn(
              "transition-all duration-700 delay-100",
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            )}>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400/80 mb-3">
                منصة تحليل مشاعر العملاء
              </p>
              <h2 className="text-4xl xl:text-5xl font-black text-white leading-tight">
                خدمة عملاء<br />
                <span className="text-transparent bg-clip-text"
                  style={{ backgroundImage: "linear-gradient(135deg, hsl(38,80%,65%) 0%, hsl(45,90%,72%) 100%)" }}>
                  أذكى وأسرع
                </span>
              </h2>
              <p className="mt-4 text-base text-white/60 leading-relaxed max-w-sm">
                منصة الذكاء الاصطناعي المتخصصة لتحليل مشاعر عملاء البنك الإسلامي الفلسطيني باللهجة الفلسطينية.
              </p>
            </div>

            {/* Feature list */}
            <div className="space-y-3">
              {features.map((f, i) => (
                <div
                  key={f.label}
                  className={cn(
                    "flex items-start gap-3 transition-all duration-500",
                    mounted ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"
                  )}
                  style={{ transitionDelay: `${150 + i * 80}ms` }}
                >
                  <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/8 ring-1 ring-white/12">
                    <f.icon className="h-4 w-4 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{f.label}</p>
                    <p className="text-xs text-white/50 mt-0.5">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom badge */}
          <div className={cn(
            "transition-all duration-700 delay-500",
            mounted ? "opacity-100" : "opacity-0"
          )}>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/8 px-4 py-2 ring-1 ring-white/12">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-subtle" />
              <span className="text-xs text-white/60">النظام يعمل · جميع الخدمات متاحة</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL: Auth Form ── */}
      <div className="relative flex w-full lg:w-[45%] xl:w-[42%] flex-col items-center justify-center bg-background px-6 py-12 sm:px-10">

        {/* Theme toggle */}
        <div className="absolute left-4 top-4">
          <ThemeToggle />
        </div>

        {/* Mobile logo */}
        <div className="mb-8 flex flex-col items-center gap-3 lg:hidden">
          <img src={pibLogo} alt="PIB Logo" className="h-14 w-14 rounded-xl object-contain ring-2 ring-primary/20" />
          <div className="text-center">
            <h1 className="text-xl font-black gradient-text">SentiBank</h1>
            <p className="text-xs text-muted-foreground">البنك الإسلامي الفلسطيني</p>
          </div>
        </div>

        <div className={cn(
          "w-full max-w-[380px] transition-all duration-700",
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        )}>
          {/* Heading */}
          <div className="mb-8 text-right">
            <h2 className="text-2xl font-black text-foreground">
              {activeTab === "login" ? "مرحباً بعودتك" : "إنشاء حساب جديد"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeTab === "login"
                ? "سجّل دخولك للوصول إلى لوحة التحكم"
                : "أدخل بياناتك لإنشاء حسابك"}
            </p>
          </div>

          {/* Tab switcher */}
          <div className="mb-6 flex gap-1 rounded-xl bg-muted p-1">
            {(["login", "signup"] as const).map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setError(null); setSuccess(null); }}
                className={cn(
                  "flex-1 rounded-lg py-2 text-sm font-semibold transition-all duration-300",
                  activeTab === tab
                    ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab === "login" ? "تسجيل الدخول" : "حساب جديد"}
              </button>
            ))}
          </div>

          {/* Login Form */}
          {activeTab === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email" className="text-sm font-medium">البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="example@pib.ps"
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    required
                    dir="ltr"
                    className="pr-10 text-left transition-all duration-200 focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password" className="text-sm font-medium">كلمة المرور</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type={showLoginPw ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    required
                    dir="ltr"
                    className="px-10 text-left transition-all duration-200 focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw(v => !v)}
                    aria-label={showLoginPw ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <Alert variant="destructive" role="alert" className="">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className={cn(
                  "w-full h-11 font-bold text-sm transition-all duration-300 ripple",
                  "bg-primary hover:bg-primary/90",
                  "shadow-[0_4px_14px_hsl(var(--primary)/0.35)] hover:shadow-[0_6px_20px_hsl(var(--primary)/0.5)]",
                  "hover:-translate-y-0.5 active:translate-y-0"
                )}
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    جاري الدخول...
                  </span>
                ) : "دخول"}
              </Button>
            </form>
          )}

          {/* Signup Form */}
          {activeTab === "signup" && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name" className="text-sm font-medium">الاسم الكامل</Label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="محمد أحمد"
                    value={signupFullName}
                    onChange={e => setSignupFullName(e.target.value)}
                    required
                    className="pr-10 transition-all duration-200 focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-email" className="text-sm font-medium">البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="example@pib.ps"
                    value={signupEmail}
                    onChange={e => setSignupEmail(e.target.value)}
                    required
                    dir="ltr"
                    className="pr-10 text-left transition-all duration-200 focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-password" className="text-sm font-medium">كلمة المرور</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-password"
                    type={showSignupPw ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={signupPassword}
                    onChange={e => setSignupPassword(e.target.value)}
                    required
                    dir="ltr"
                    className="px-10 text-left transition-all duration-200 focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPw(v => !v)}
                    aria-label={showSignupPw ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showSignupPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">6 أحرف على الأقل · يُفضّل مزج الأحرف والأرقام</p>
              </div>

              {error && (
                <Alert variant="destructive" role="alert" className="">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert role="status" className="border-positive/30 bg-positive/8">
                  <CheckCircle className="h-4 w-4 text-positive" />
                  <AlertDescription className="text-positive">{success}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className={cn(
                  "w-full h-11 font-bold text-sm transition-all duration-300 ripple",
                  "bg-primary hover:bg-primary/90",
                  "shadow-[0_4px_14px_hsl(var(--primary)/0.35)] hover:shadow-[0_6px_20px_hsl(var(--primary)/0.5)]",
                  "hover:-translate-y-0.5 active:translate-y-0"
                )}
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    جاري الإنشاء...
                  </span>
                ) : "إنشاء الحساب"}
              </Button>
            </form>
          )}

          {/* Footer */}
          <p className="mt-8 text-center text-xs text-muted-foreground/60">
            © 2026 البنك الإسلامي الفلسطيني · جميع الحقوق محفوظة
          </p>
        </div>
      </div>
    </div>
  );
}
