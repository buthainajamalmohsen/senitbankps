import { useNavigate } from "react-router-dom";
import {
    ShieldCheck,
    MessageSquare,
    BrainCircuit,
    BarChart3,
    ChevronRight,
    Globe,
    ArrowRight,
    CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import pibLogo from "@/assets/pib-logo.jpg";

export default function Landing() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen scroll-smooth bg-slate-50 font-sans selection:bg-emerald-100 selection:text-emerald-900" dir="rtl">
            {/* Header */}
            <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
                <div className="container mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <img src={pibLogo} alt="PIB Logo" className="h-12 w-12 object-contain" />
                        <div>
                            <h1 className="text-xl font-bold text-slate-900 tracking-tight">SentiBank</h1>
                            <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">Intelligent Banking Support</p>
                        </div>
                    </div>

                    <nav className="hidden md:flex items-center gap-10 text-sm font-medium text-slate-600">
                        <a href="#features" className="hover:text-emerald-600 transition-colors">المميزات</a>
                        <a href="#about" className="hover:text-emerald-600 transition-colors">عن المنصة</a>
                        <a href="#contact" className="hover:text-emerald-600 transition-colors">تواصل معنا</a>
                    </nav>

                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            className="hidden sm:flex text-slate-600"
                            onClick={() => navigate("/auth")}
                        >
                            تسجيل الدخول
                        </Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-200"
                            onClick={() => navigate("/auth")}
                        >
                            ابدأ الآن
                        </Button>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="pt-40 pb-20 overflow-hidden">
                <div className="container mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
                    <div className="space-y-8 animate-fade-in">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold">
                            <ShieldCheck className="w-4 h-4" />
                            <span>منصة معتمدة للبنك الإسلامي الفلسطيني</span>
                        </div>
                        <h2 className="text-5xl lg:text-6xl font-black text-slate-900 leading-[1.15]">
                            حول جودة خدمة <br />
                            <span className="text-emerald-600 italic">عملائك عبر الذكاء الاصطناعي</span>
                        </h2>
                        <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
                            SentiBank هي المنصة الأكثر ذكاءً لتحليل مشاعر العملاء وتقييم أداء فريق الدعم الفني عبر واتساب، مما يضمن تجربة مصرفية لا تُنسى.
                        </p>
                        <div className="flex flex-wrap gap-4 pt-4">
                            <Button
                                size="lg"
                                className="h-14 px-8 bg-emerald-600 hover:bg-emerald-700 text-white text-lg gap-2 shadow-xl shadow-emerald-100"
                                onClick={() => navigate("/auth")}
                            >
                                دخول لوحة التحكم
                                <ArrowRight className="w-5 h-5 ml-2 mr-0" />
                            </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-8 pt-8 border-t border-slate-200">
                            <div>
                                <p className="text-3xl font-black text-slate-900">+10k</p>
                                <p className="text-sm text-slate-500">رسالة محللة</p>
                            </div>
                            <div>
                                <p className="text-3xl font-black text-slate-900">99%</p>
                                <p className="text-sm text-slate-500">دقة التحليل</p>
                            </div>
                            <div>
                                <p className="text-3xl font-black text-slate-900">24/7</p>
                                <p className="text-sm text-slate-500">مراقبة ذكية</p>
                            </div>
                        </div>
                    </div>

                    <div className="relative animate-fade-in delay-200">
                        <div className="absolute -top-20 -right-20 w-80 h-80 bg-emerald-200/30 rounded-full blur-3xl animate-pulse" />
                        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl animate-pulse delay-1000" />

                        <div className="relative bg-white p-4 rounded-3xl shadow-2xl border border-slate-100 overflow-hidden transform group hover:scale-[1.02] transition-transform duration-500">
                            <div className="bg-slate-50 rounded-2xl p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold">SM</div>
                                        <div>
                                            <p className="text-sm font-bold">سامر محمد</p>
                                            <p className="text-[10px] text-slate-500 italic">عميل PIB</p>
                                        </div>
                                    </div>
                                    <div className="px-2 py-1 rounded bg-red-100 text-red-600 text-[10px] font-bold">Case: Angry</div>
                                </div>
                                <div className="p-3 bg-white rounded-xl text-sm border border-slate-100 text-slate-700 italic shadow-sm">
                                    "لقد واجهت مشكلة في تفعيل بطاقتي لمدة يومين ولم يتم الرد علي!"
                                </div>
                                <div className="pt-2">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] text-slate-500">تحليل المشاعر (AI)</span>
                                        <span className="text-[10px] text-red-600 font-bold">88% Negative</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                        <div className="h-full bg-red-500 w-[88%]" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[10px]">
                                    <div className="p-2 bg-emerald-50 rounded border border-emerald-100 text-emerald-700 text-center font-bold">تحويل لمشرف</div>
                                    <div className="p-2 bg-slate-900 rounded text-white text-center font-bold">رد تلقائي سريع</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="scroll-mt-24 py-24 bg-white relative">
                <div className="container mx-auto px-6">
                    <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
                        <h3 className="text-3xl font-black text-slate-900">مميزات تجعل SentiBank فريداً</h3>
                        <p className="text-slate-600 leading-relaxed">
                            لقد قمنا ببناء نظام متكامل يجمع بين قوة الذكاء الاصطناعي وسهولة التكامل مع القنوات الحالية للبنك.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        <FeatureCard
                            icon={<BrainCircuit className="w-8 h-8 text-emerald-600" />}
                            title="تحليل مشاعر فوري"
                            desc="يعتمد النظام على نموذج BERT المخصص للغة العربية لفهم نبرة العميل وتصنيفها فورياً."
                        />
                        <FeatureCard
                            icon={<MessageSquare className="w-8 h-8 text-emerald-600" />}
                            title="تكامل واتساب السحابي"
                            desc="ربط مباشر مع Meta WhatsApp API لإدارة كافة المحادثات من واجهة واحدة وبشكل رسمي."
                        />
                        <FeatureCard
                            icon={<BarChart3 className="w-8 h-8 text-emerald-600" />}
                            title="لوحة تحليلات ذكية"
                            desc="تقارير يومية عن أداء الموظفين، معدلات الرضا، وأهم المشاكل التي تواجه عملاء البنك."
                        />
                    </div>
                </div>
            </section>

            {/* About Section */}
            <section id="about" className="scroll-mt-24 py-24 bg-slate-50">
                <div className="container mx-auto px-6">
                    <div className="bg-emerald-900 rounded-[3rem] p-12 lg:p-20 relative overflow-hidden text-white shadow-2xl">
                        <div className="absolute top-0 right-0 w-1/2 h-full bg-emerald-800/30 skew-x-12 transform translate-x-20" />

                        <div className="relative z-10 grid md:grid-cols-2 gap-12 items-center">
                            <div className="space-y-6">
                                <h3 className="text-4xl font-black leading-tight">
                                    نحن نطور حلولاً رقمية تليق بمكانة <br /> <span className="text-emerald-400 font-serif italic text-5xl">البنك الإسلامي الفلسطيني</span>
                                </h3>
                                <p className="text-emerald-100/80 leading-relaxed text-lg italic">
                                    "التزامنا هو توفير أحدث التقنيات لضمان أن كل عميل لدى PIB يحصل على الاهتمام الذي يستحقه في أسرع وقت ممكن."
                                </p>
                                <ul className="space-y-4 pt-4">
                                    <li className="flex items-center gap-3">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                                        <span>تشفير بيانات متقدم لضمان الخصوصية المصرفية.</span>
                                    </li>
                                    <li className="flex items-center gap-3">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                                        <span>تقارير جودة مؤتمتة بنسبة 100%.</span>
                                    </li>
                                </ul>
                            </div>
                            <div className="flex justify-center">
                                <div className="w-64 h-64 border-8 border-emerald-400/20 rounded-full flex items-center justify-center animate-rotate-slow">
                                    <div className="w-48 h-48 border-8 border-emerald-400/50 rounded-full flex items-center justify-center">
                                        <div className="w-32 h-32 bg-emerald-400 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(52,211,153,0.5)]">
                                            <Globe className="w-16 h-16 text-emerald-900 animate-pulse" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Contact & Footer Section */}
            <section id="contact" className="scroll-mt-24 py-24 bg-white border-t border-slate-100">
                <div className="container mx-auto px-6">
                    <div className="grid md:grid-cols-3 gap-12 text-center md:text-right">
                        <div className="space-y-4">
                            <h4 className="text-lg font-bold text-slate-900">اتصل بنا</h4>
                            <p className="text-slate-600 text-sm">هاتف: 970597992340+</p>
                            <p className="text-slate-600 text-sm">البريد: info@pib.ps</p>
                        </div>
                        <div className="space-y-4">
                            <h4 className="text-lg font-bold text-slate-900">المقر الرئيسي</h4>
                            <p className="text-slate-600 text-sm">شارع القدس، أبو ديس</p>
                            <p className="text-slate-600 text-sm">القدس، فلسطين</p>
                        </div>
                        <div className="space-y-4">
                            <h4 className="text-lg font-bold text-slate-900">روابط هامة</h4>
                            <div className="flex flex-col gap-2">
                                <a href="#" className="text-emerald-600 text-sm hover:underline">سياسة الخصوصية</a>
                                <a href="#" className="text-emerald-600 text-sm hover:underline">شروط الخدمة</a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-12 bg-slate-900 text-white">
                <div className="container mx-auto px-6">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-8">
                        <div className="flex items-center gap-3">
                            <img src={pibLogo} alt="PIB Logo" className="h-10 w-10 object-contain brightness-0 invert" />
                            <p className="font-bold">نظام SentiBank لإدارة الجودة</p>
                        </div>
                        <p className="text-slate-400 text-sm">مشروع معتمد للبنك الإسلامي الفلسطيني &copy; 2026</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
    return (
        <div className="p-8 bg-slate-50 rounded-3xl border border-transparent hover:border-emerald-100 hover:bg-white transition-all duration-300 group shadow-sm hover:shadow-xl hover-lift">
            <div className="mb-6 p-4 bg-white rounded-2xl w-fit shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
                {icon}
            </div>
            <h4 className="text-xl font-black text-slate-900 mb-3">{title}</h4>
            <p className="text-slate-600 text-sm leading-relaxed">{desc}</p>
            <div className="mt-6 flex items-center gap-2 text-emerald-600 font-bold text-xs">
                اقرأ المزيد <ChevronRight className="w-4 h-4 ml-1" />
            </div>
        </div>
    );
}
