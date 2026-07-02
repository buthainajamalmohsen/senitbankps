import os
import sys
from fpdf import FPDF
import arabic_reshaper
from bidi.algorithm import get_display

class ArabicPDF(FPDF):
    def header(self):
        # Arial Bold, Arabic
        self.set_font('Arial', 'B', 10)
        self.set_text_color(100, 100, 100)
        title = self.ar("SentiBank - وثيقة مشروع إدارة جودة خدمة العملاء (البنك الإسلامي الفلسطيني)")
        self.cell(0, 10, title, border=0, align='C')
        self.ln(10)
        # Draw line under header
        self.set_draw_color(200, 200, 200)
        self.line(10, 20, 200, 20)
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', '', 8)
        self.set_text_color(150, 150, 150)
        # Page number
        page_num = self.ar(f"صفحة {self.page_no()}")
        self.cell(0, 10, page_num, border=0, align='C')

    def ar(self, text):
        if not text:
            return ""
        # Reshape and bidirectional processing
        reshaped = arabic_reshaper.reshape(text)
        return get_display(reshaped)

def create_pdf(output_path):
    pdf = ArabicPDF(orientation='P', unit='mm', format='A4')
    pdf.set_margins(15, 20, 15)
    
    # Load Font BEFORE add_page()
    font_path = "C:\\Windows\\Fonts\\arial.ttf"
    font_bold_path = "C:\\Windows\\Fonts\\arialbd.ttf"
    
    pdf.add_font('Arial', '', font_path)
    pdf.add_font('Arial', 'B', font_bold_path)
    
    # Set default font BEFORE add_page()
    pdf.set_font('Arial', '', 10)
    
    pdf.add_page()
    
    # Title Page/Header
    pdf.set_font('Arial', 'B', 22)
    pdf.set_text_color(16, 124, 65) # PIB/Emerald green color
    pdf.ln(10)
    pdf.multi_cell(0, 12, pdf.ar("وثيقة مشروع SentiBank"), border=0, align='C', new_x="LMARGIN")
    pdf.set_font('Arial', 'B', 14)
    pdf.set_text_color(50, 50, 50)
    pdf.multi_cell(0, 10, pdf.ar("نظام تحليل المشاعر وتقييم أداء خدمة العملاء بالذكاء الاصطناعي"), border=0, align='C', new_x="LMARGIN")
    pdf.set_font('Arial', '', 11)
    pdf.set_text_color(100, 100, 100)
    pdf.cell(0, 8, pdf.ar("مطور خصيصاً لصالح: البنك الإسلامي الفلسطيني (PIB)"), border=0, align='C')
    pdf.ln(15)

    # Styles helper
    def add_section_header(title):
        pdf.ln(6)
        pdf.set_font('Arial', 'B', 14)
        pdf.set_text_color(16, 124, 65) # Green
        pdf.multi_cell(0, 8, pdf.ar(title), border=0, align='R', new_x="LMARGIN")
        pdf.ln(2)
        pdf.set_draw_color(16, 124, 65)
        pdf.set_line_width(0.5)
        y = pdf.get_y()
        pdf.line(15, y, 195, y)
        pdf.ln(4)

    def add_paragraph(text, bold=False, size=10, color=(60, 60, 60), bullet=False):
        pdf.set_font('Arial', 'B' if bold else '', size)
        pdf.set_text_color(*color)
        
        lines = text.strip().split('\n')
        for line in lines:
            line_str = line.strip()
            if not line_str:
                pdf.ln(2)
                continue
            
            if bullet:
                formatted_line = f"• {line_str}"
            else:
                formatted_line = line_str
                
            # Render right-aligned
            pdf.multi_cell(0, 6, pdf.ar(formatted_line), border=0, align='R', new_x="LMARGIN")
        pdf.ln(2)

    # Section 1
    add_section_header("1. التعريف العام بالمشروع (Project Overview)")
    add_paragraph(
        "مشروع SentiBank هو عبارة عن منصة ذكية متكاملة مصممة للبنك الإسلامي الفلسطيني (PIB)، تهدف إلى تطوير وتحسين جودة خدمة العملاء الرقمية ومراقبة جودة المحادثات بشكل فوري ومؤتمت.\n"
        "يربط المشروع بين قنوات التواصل السريعة للعملاء (تحديداً تطبيق الواتساب WhatsApp عبر Meta Cloud API) وبين محرك ذكاء اصطناعي يعتمد على نماذج لغوية متقدمة لتحليل وفهم طبيعة الرسائل الواردة وصحة مسار المعالجة.\n"
        "يقوم النظام بالتقاط كافة الرسائل، واستخراج النصوص من الملفات الصوتية والصور، وتصنيف المحادثة إلى الفئة المصرفية الصحيحة، وتحديد نبرة ومشاعر العميل (إيجابي، سلبي، محايد) لضمان الاستجابة السريعة وتوجيه الحالات الحرجة للموظف الأنسب."
    )

    # Section 2
    add_section_header("2. الهيكلية التقنية ونظام العمل (System Architecture)")
    add_paragraph(
        "يتكون النظام من أربعة أجزاء أساسية تعمل بتكامل تام:\n"
        "1. واجهة الويب (Frontend Dashboard): تطبيق ويب تفاعلي مبني باستخدام React وTypeScript مع Tailwind CSS للتحكم بالمحادثات وعرض الإحصائيات الفورية والتقارير.\n"
        "2. خادم المعالجة الأساسي (Backend Node.js): تطبيق Express.js يعمل على إدارة بوابات التواصل (Webhooks) التابعة لـ Meta WhatsApp، وإرسال الرسائل الصادرة، والتكامل مع قاعدة البيانات السحابية.\n"
        "3. خادم التصنيف المحلي (Python FastAPI): خادم مخصص يقوم بتحميل نموذج AraBERT المدرب محلياً لتصنيف المعاملات المصرفية بدقة دون الاعتماد على خوادم خارجية لضمان سرية وأمن البيانات.\n"
        "4. قاعدة البيانات الفورية (Supabase DB & Storage): تستخدم لحفظ سجل المحادثات والرسائل والتقييمات، وتحديث لوحة التحكم بشكل لحظي (Real-time Sync) دون الحاجة لإعادة تحميل الصفحة."
    )

    # Section 3
    add_section_header("3. المكونات والتقنيات والأدوات المستخدمة (Tech Stack)")
    add_paragraph("الواجهة الأمامية (Frontend Dashboard):", bold=True)
    add_paragraph(
        "Vite + React + TypeScript: لبناء بيئة تطوير سريعة وتطبيق موثوق.\n"
        "Tailwind CSS + shadcn/ui: لتصميم واجهة مستخدم حديثة ومتوافقة بالكامل مع الاتجاه من اليمين إلى اليسار (RTL).\n"
        "Recharts: لإنشاء الرسوم البيانية التفاعلية مثل تحليل المشاعر وقمم ساعات الخدمة وأداء الموظفين.",
        bullet=True
    )
    
    add_paragraph("خادم الخلفية والذكاء الاصطناعي (Backend & AI Engines):", bold=True)
    add_paragraph(
        "Node.js & Express: لمعالجة منطق العمل وإدارة الـ Webhooks.\n"
        "AraBERT (BERT-base-arabertv02): نموذج معالجة اللغة الطبيعية للغة العربية، تم تدريبه على مجموعة بيانات واتساب البنك الإسلامي الفلسطيني PIB لتصنيف موضوع الرسالة بدقة.\n"
        "CAMeL-BERT DA: لتصنيف مشاعر الرسائل بالعامية والمشاعر المصرفية.\n"
        "Gemini 2.0 (عبر OpenRouter): لتوليد الردود المقترحة، والنسخ الصوتي، وتلخيص المحادثات وتقييم الموظفين.",
        bullet=True
    )

    # Section 4
    add_section_header("4. المميزات والخصائص الفنية (Key Features)")
    
    add_paragraph("أ. معالجة الصور والتسجيلات الصوتية (OCR & Audio Transcription):", bold=True)
    add_paragraph("يقوم النظام بتحميل الصور والرسائل الصوتية المرفقة من العميل فوراً وتخزينها في Supabase Storage، ومن ثم استدعاء نموذج Gemini لاستخراج النصوص العربية بدقة (سواء المكتوبة في الصورة أو المنطوقة باللهجة الفلسطينية)، مما يتيح تصنيفها كرسالة نصية طبيعية.")
    
    add_paragraph("ب. التوزيع التلقائي المتوازن للمحادثات (Load-Balanced Auto Routing):", bold=True)
    add_paragraph("يقوم النظام بفحص عدد المحادثات النشطة لكل موظف خدمة عملاء متاح، ويقوم تلقائياً بتعيين المحادثة الجديدة للموظف ذي عبء العمل الأقل لضمان توزيع عادل للجهد وسرعة استجابة قصوى.")
    
    add_paragraph("ج. التنبيهات الفورية للحالات الحرجة (Real-time Critical Alerts):", bold=True)
    add_paragraph("عند اكتشاف رسائل سلبية بشكل حاد أو بلاغات احتيال، يقوم الخادم ببث تنبيه أحمر عاجل فوراً لجميع المشرفين في لوحة التحكم (Toast Notification) لتسهيل التدخل والحل الفوري.")
    
    add_paragraph("د. اقتراحات الردود الذكية (AI Suggested Replies):", bold=True)
    add_paragraph("يقرأ النظام سياق آخر 5 رسائل في المحادثة ويقترح للموظف 3 ردود جاهزة مصاغة بالعامية الفلسطينية المبسطة لتسريع عملية الرد بنقرة واحدة.")
    
    add_paragraph("هـ. التقييم التلقائي للأداء (Auto-Evaluation):", bold=True)
    add_paragraph("يقوم المشرف بنقر زر التقييم لتقوم خوارزمية الذكاء الاصطناعي بتحليل جودة الدعم المقدم من الموظف وإصدار تقرير بجودة العمل وعلامة من 10 ونقاط القوة والتحسين.")

    # Section 5
    add_section_header("5. هيكلية جداول البيانات (Database Schema)")
    add_paragraph(
        "يحتوي نظام البيانات في Supabase على الجداول الأساسية التالية:\n"
        "• profiles: الملف الشخصي للموظفين (الاسم، البريد الإلكتروني للبنك، القسم، البيانات الأساسية).\n"
        "• user_roles: صلاحية المستخدم داخل النظام (مدير النظام admin، المشرف manager، موظف الدعم employee).\n"
        "• conversations: بيانات المحادثات (معلومات العميل، القناة، الحالة، المشاعر، التصنيف، المشرف المسؤول، ملخص الأداء، وعلامة المحادثة).\n"
        "• conversation_messages: الأرشيف الكامل للرسائل (المحتوى، نوع المرسل عميل/موظف، المرفقات، والتفريغ النصي للمستندات الصوتية والبصرية).\n"
        "• evaluations: تقارير تقييم جودة الدعم وسجلات أداء الموظفين المعتمدة من المشرفين.\n"
        "• system_settings: إعدادات النظام الحية مثل توزيع العمل، والنموذج الفعال، والمعاملات والرموز الأمنية للربط السحابي."
    )

    # Section 6
    add_section_header("6. طريقة عمل دورة البيانات والتكامل (Workflows)")
    add_paragraph(
        "1. استقبال الرسائل (Inbound): يرسل العميل رسالة -> يستقبلها Meta API -> تحول إلى Webhook خادم Node.js -> يرد الخادم بـ 200 OK فوراً -> يعالج الرسالة صوتياً وبصرياً عبر Gemini -> يحلل المشاعر والتصنيف عبر AraBERT و CAMeL-Lab -> يحفظها في Supabase -> يتم التعيين التلقائي -> تظهر للموظف فوراً.\n"
        "2. إرسال الرسائل (Outbound): يكتب الموظف رد أو يختار اقتراح -> يرسل للـ Backend -> يتم التأكد من صلاحية التوكن والمسؤولية -> ترسل الرسالة عبر Meta API إلى هاتف العميل -> يتم حفظ الرسالة في الأرشيف فوراً."
    )

    pdf.output(output_path)
    print(f"PDF successfully created at: {output_path}")

if __name__ == "__main__":
    output_file = "c:\\senitbankps\\SentiBank_Documentation.pdf"
    create_pdf(output_file)
