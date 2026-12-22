import fs from 'fs';
import path from 'path';

const csvFilePath = path.join(process.cwd(), 'PIB_WhatsApp_Dataset.csv');
const rawData = fs.readFileSync(csvFilePath, 'utf-8');

function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('/');
    if (parts.length === 3) {
        const [month, day, year] = parts;
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    return dateStr;
}

function analyzeSentiment(text) {
    const fullText = text.toLowerCase();
    const negativeKeywords = ["سيء", "زفت", "مشكلة", "تأخير", "طولتوا", "غير مقبول", "عطل", "ما زبط", "واقف", "ليش", "نعتذر", "شكوى", "خطأ", "فاشل", "بطيء", "مش شغال"];
    const positiveKeywords = ["شكرا", "يعطيك العافية", "ممتاز", "رائع", "خدمة جيدة", "بارك الله", "تمام", "أشكرك", "ما قصرت", "افضل خدمة", "جزاكم الله", "اروع", "يسلمو"];

    let neg = 0, pos = 0;
    negativeKeywords.forEach(word => { if (fullText.includes(word)) neg++; });
    positiveKeywords.forEach(word => { if (fullText.includes(word)) pos++; });

    if (neg > 0) return "Negative";
    if (pos > 0) return "Positive";
    return "Neutral";
}

const rows = rawData.split('\n').slice(1).map(line => {
    const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(col => col.replace(/"/g, '').trim());
    if (columns.length < 13) return null;

    return {
        id: columns[0],
        main_type: columns[3],
        sub_type1: columns[4],
        sender: columns[6],
        agent_name: columns[7],
        message: columns[8],
        language: columns[10],
        date: formatDate(columns[11]),
        time: columns[12]
    };
}).filter(r => r !== null && r.id);

const conversations = {};
rows.forEach(row => {
    if (!conversations[row.id]) conversations[row.id] = [];
    conversations[row.id].push(row);
});

const finalOutput = Object.keys(conversations).map(convId => {
    const msgs = conversations[convId];
    msgs.sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));

    // استخراج ميزات المحادثة من أول رسالة (باعتبارها ثابتة للمحادثة)
    const firstMsg = msgs[0];

    let fullTextForAnalysis = "";
    let formattedTranscript = "Content Sender Sent At\n";

    msgs.forEach(msg => {
        formattedTranscript += `${msg.time} ${msg.date} ${msg.sender} ${msg.message}\n`;
        fullTextForAnalysis += " " + msg.message;
    });

    return {
        conversation_id: convId,
        content: formattedTranscript,
        sentiment: analyzeSentiment(fullTextForAnalysis),
        agent_name: firstMsg.agent_name,
        main_type: firstMsg.main_type,
        sub_type1: firstMsg.sub_type1,
        language: firstMsg.language
    };
});

const outputPath = path.join(process.cwd(), 'processed_conversations.json');
fs.writeFileSync(outputPath, JSON.stringify(finalOutput, null, 2), 'utf-8');
console.log(`✅ Processed ${finalOutput.length} conversations with extended features.`);
