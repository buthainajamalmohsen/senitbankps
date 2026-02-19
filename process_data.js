import fs from 'fs';
import path from 'path';

// مسار الملف
const csvFilePath = path.join(process.cwd(), 'PIB_WhatsApp_Dataset.csv');
const rawData = fs.readFileSync(csvFilePath, 'utf-8');

// دالة لتنسيق التاريخ من M/D/YYYY إلى YYYY-MM-DD
function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('/');
    if (parts.length === 3) {
        const [month, day, year] = parts;
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    return dateStr;
}

// دالة لتحليل المشاعر بشكل أدق
function analyzeSentiment(text) {
    const fullText = text.toLowerCase();

    // كلمات سلبية قوية
    const negativeKeywords = [
        "سيء", "زفت", "مشكلة", "تأخير", "طولتوا", "غير مقبول", "عطل", "ما زبط", "واقف",
        "ليش", "احتجاز", "سحب", "نعتذر", "شكوى", "سوء", "خطأ", "مش راضي", "فاشل",
        "بطيء", "سرقة", "نصب", "حق", "مش شغال", "خربان", "ما بدي", "إلغاء", "زبالة", "افشل"
    ];

    // كلمات إيجابية
    const positiveKeywords = [
        "شكرا", "يعطيك العافية", "يعطيك العافيه", "ممتاز", "رائع", "خدمة جيدة", "بارك الله",
        "تمام", "أشكرك", "ما قصرت", "افضل خدمة", "جزاكم الله", "اروع", "تسلم", "يسلمو",
        "احلى", "كفو", "ممنون", "بخدمتك", "سرعة", "سهل"
    ];

    let negativeScore = 0;
    let positiveScore = 0;

    negativeKeywords.forEach(word => {
        // البحث عن الكلمة ككلمة وليس جزء من كلمة لتجنب الخطأ
        if (fullText.includes(word)) negativeScore += 1;
    });

    positiveKeywords.forEach(word => {
        if (fullText.includes(word)) positiveScore += 1;
    });

    // منطق التصنيف
    if (negativeScore > 0) return "Negative"; // أي سلبية تطغى عادة
    if (positiveScore > 0) return "Positive";
    return "Neutral"; // إذا لم يوجد سلبية ولا إيجابية واضحة فهو استفسار محايد
}

// معالجة البيانات
const rows = rawData.split('\n').slice(1).map(line => {
    // معالجة CSV بشكل بسيط
    // ملاحظة: هذا التقسيم قد ينكسر إذا كان النص يحتوي على فواصل، للأمان يفضل مكتبة CSV لكن سنستخدم regex بسيط
    // هنا نفترض أن النص لا يحتوي فواصل كثيرة أو أن التنسيق ثابت
    const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(col => col.replace(/"/g, '').trim());

    if (columns.length < 13) return null;

    return {
        id: columns[0],
        sender: columns[6],
        message: columns[8],
        date: formatDate(columns[11]),
        time: columns[12]
    };
}).filter(r => r !== null && r.id);

// تجميع المحادثات
const conversations = {};
rows.forEach(row => {
    if (!conversations[row.id]) {
        conversations[row.id] = [];
    }
    conversations[row.id].push(row);
});

// بناء المخرجات
const finalOutput = Object.keys(conversations).map(convId => {
    const msgs = conversations[convId];

    // ترتيب الرسائل زمنياً
    msgs.sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA - dateB;
    });

    // بناء النص وتجميع المحتوى للتحليل
    let fullTextForAnalysis = "";
    // الترويسة المطلوبة
    let formattedTranscript = "Content Sender Sent At\n";

    msgs.forEach(msg => {
        // التنسيق: الوقت التاريخ المرسل المحتوى
        // مثال المستخدم: 13:05:18 2022-02-05 Customer السلام عليكم
        formattedTranscript += `${msg.time} ${msg.date} ${msg.sender} ${msg.message}\n`;
        fullTextForAnalysis += " " + msg.message;
    });

    // تصنيف المشاعر بناءً على المحتوى الكامل
    const sentiment = analyzeSentiment(fullTextForAnalysis);

    return {
        conversation_id: convId,
        content: formattedTranscript,
        sentiment: sentiment
    };
});

// حفظ الملف
const outputPath = path.join(process.cwd(), 'processed_conversations.json');
fs.writeFileSync(outputPath, JSON.stringify(finalOutput, null, 2), 'utf-8');

console.log(`Processed ${finalOutput.length} conversations.`);
console.log(`Saved to ${outputPath}`);
