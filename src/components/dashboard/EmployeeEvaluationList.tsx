import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter } from "lucide-react";
import { EmployeeEvaluationCard } from "./EmployeeEvaluationCard";

// Mock data for employees with message evaluations
const employeesData = [
  {
    id: "1",
    name: "سارة خليل",
    department: "خدمة العملاء",
    overallScore: 8.7,
    totalConversations: 156,
    avgResponseTime: "2.1 د",
    trend: 5,
    messages: [
      {
        id: "m1",
        customerMessage: "لقد واجهت مشكلة في تحويل الأموال من حسابي، الرجاء المساعدة",
        employeeResponse: "أتفهم قلقك تماماً. دعني أتحقق من حسابك الآن. هل يمكنك إخباري برقم الحساب المُرسل منه؟",
        summary: "استجابة مهنية وسريعة مع إظهار التعاطف. الموظف بدأ بتفهم مشاعر العميل ثم انتقل لحل المشكلة بشكل منظم.",
        score: 9,
        sentiment: "positive" as const,
      },
      {
        id: "m2",
        customerMessage: "التطبيق لا يعمل منذ الصباح وأحتاج لدفع فاتورة عاجلة",
        employeeResponse: "نعتذر عن الإزعاج. يمكنني مساعدتك بدفع الفاتورة عبر الهاتف. ما هي تفاصيل الفاتورة؟",
        summary: "تقديم حل بديل فوري للمشكلة التقنية. الموظف أظهر مبادرة جيدة في تقديم حلول عملية.",
        score: 8,
        sentiment: "positive" as const,
      },
      {
        id: "m3",
        customerMessage: "كم رسوم التحويل الدولي؟",
        employeeResponse: "رسوم التحويل الدولي 15 شيكل للتحويلات حتى 1000 دولار، و25 شيكل لما فوق ذلك.",
        summary: "إجابة مباشرة وواضحة على استفسار العميل مع تفاصيل كافية.",
        score: 9,
        sentiment: "neutral" as const,
      },
    ],
  },
  {
    id: "2",
    name: "أحمد محمود",
    department: "الدعم الفني",
    overallScore: 7.4,
    totalConversations: 98,
    avgResponseTime: "3.5 د",
    trend: -2,
    messages: [
      {
        id: "m4",
        customerMessage: "لماذا تم خصم مبلغ من حسابي دون علمي؟",
        employeeResponse: "سأتحقق من ذلك. هل يمكنك إرسال كشف الحساب؟",
        summary: "الرد كان مختصراً جداً دون إظهار تعاطف كافٍ مع قلق العميل بشأن خصم غير متوقع.",
        score: 6,
        sentiment: "neutral" as const,
      },
      {
        id: "m5",
        customerMessage: "أريد إلغاء بطاقتي الائتمانية فوراً",
        employeeResponse: "حسناً، سأقوم بإلغاء البطاقة. هل هناك سبب معين؟ ربما يمكننا حل المشكلة.",
        summary: "محاولة جيدة للاحتفاظ بالعميل مع الاستجابة لطلبه. أظهر الموظف اهتماماً بمعرفة السبب.",
        score: 8,
        sentiment: "positive" as const,
      },
    ],
  },
  {
    id: "3",
    name: "منى عبدالله",
    department: "خدمة العملاء",
    overallScore: 9.2,
    totalConversations: 203,
    avgResponseTime: "1.8 د",
    trend: 8,
    messages: [
      {
        id: "m6",
        customerMessage: "أنا غاضب جداً! انتظرت أكثر من ساعة للرد!",
        employeeResponse: "أعتذر بشدة عن التأخير الذي واجهته. أتفهم تماماً إحباطك وأقدر صبرك. دعني أولوي مساعدتك الآن وأضمن حل مشكلتك بأسرع وقت.",
        summary: "استجابة ممتازة للعميل الغاضب. الموظفة أظهرت تعاطفاً عالياً واعتذرت بصدق مع التأكيد على أولوية حل المشكلة.",
        score: 10,
        sentiment: "positive" as const,
      },
      {
        id: "m7",
        customerMessage: "شكراً على المساعدة السريعة",
        employeeResponse: "سعيدة بخدمتك دائماً! لا تتردد في التواصل معنا في أي وقت. هل هناك شيء آخر يمكنني مساعدتك به؟",
        summary: "إغلاق احترافي للمحادثة مع عرض المزيد من المساعدة وترك انطباع إيجابي.",
        score: 9,
        sentiment: "positive" as const,
      },
    ],
  },
  {
    id: "4",
    name: "يوسف حسن",
    department: "المبيعات",
    overallScore: 6.8,
    totalConversations: 67,
    avgResponseTime: "4.2 د",
    trend: -5,
    messages: [
      {
        id: "m8",
        customerMessage: "أريد معرفة المزيد عن القروض الشخصية",
        employeeResponse: "نقدم قروض بفائدة 8%. ما المبلغ الذي تحتاجه؟",
        summary: "رد مختصر جداً دون شرح كافٍ للمنتج أو طرح أسئلة لفهم احتياجات العميل بشكل أفضل.",
        score: 5,
        sentiment: "neutral" as const,
      },
      {
        id: "m9",
        customerMessage: "ما الفرق بين الحساب الجاري والتوفير؟",
        employeeResponse: "الحساب الجاري للعمليات اليومية بدون فائدة، والتوفير يعطي فائدة 3% سنوياً لكن مع حد للسحب. أيهما يناسب احتياجاتك أكثر؟",
        summary: "شرح واضح ومقارنة مفيدة مع سؤال لتحديد احتياجات العميل.",
        score: 8,
        sentiment: "positive" as const,
      },
    ],
  },
];

export function EmployeeEvaluationList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("score");

  const filteredEmployees = employeesData
    .filter((emp) =>
      emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.department.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "score") return b.overallScore - a.overallScore;
      if (sortBy === "conversations") return b.totalConversations - a.totalConversations;
      if (sortBy === "trend") return b.trend - a.trend;
      return 0;
    });

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold">تقييم أداء الموظفين</h3>
          <p className="text-sm text-muted-foreground">
            تقييم كل موظف مع تلخيص للرسائل بالذكاء الاصطناعي
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="بحث عن موظف..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-[200px] pr-9"
            />
          </div>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 ml-2" />
              <SelectValue placeholder="ترتيب حسب" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="score">التقييم الأعلى</SelectItem>
              <SelectItem value="conversations">عدد المحادثات</SelectItem>
              <SelectItem value="trend">التحسن الأكبر</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-primary">
            {(employeesData.reduce((sum, e) => sum + e.overallScore, 0) / employeesData.length).toFixed(1)}
          </div>
          <p className="text-sm text-muted-foreground">متوسط التقييم العام</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-positive">
            {employeesData.filter((e) => e.overallScore >= 8).length}
          </div>
          <p className="text-sm text-muted-foreground">أداء ممتاز</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-warning">
            {employeesData.filter((e) => e.overallScore >= 6 && e.overallScore < 8).length}
          </div>
          <p className="text-sm text-muted-foreground">أداء جيد</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-negative">
            {employeesData.filter((e) => e.overallScore < 6).length}
          </div>
          <p className="text-sm text-muted-foreground">يحتاج تحسين</p>
        </div>
      </div>

      {/* Employee Cards */}
      <div className="space-y-4">
        {filteredEmployees.map((employee) => (
          <EmployeeEvaluationCard key={employee.id} employee={employee} />
        ))}
      </div>

      {filteredEmployees.length === 0 && (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">لا يوجد موظفين مطابقين للبحث</p>
        </div>
      )}
    </div>
  );
}
