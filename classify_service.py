import sys
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import json
import io

# إجبار المخرجات على استخدام ترميز UTF-8 لتجنب مشاكل اللغة العربية في ويندوز
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# تحميل الموديل الذي تدربنا عليه لتوّنا
model_path = "./fine_tuned_pib_model"
tokenizer = AutoTokenizer.from_pretrained(model_path)
model = AutoModelForSequenceClassification.from_pretrained(model_path)

def classify(text):
    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=128, padding=True)
    with torch.no_grad():
        outputs = model(**inputs)
    
    # الحصول على الرقم التعريفي للفئة الأعلى احتمالية
    probs = torch.nn.functional.softmax(outputs.logits, dim=-1)
    label_id = torch.argmax(probs, dim=-1).item()
    score = probs[0][label_id].item()
    
    # تحويل الرقم إلى الاسم النصي (مثلاً من 5 إلى "شكاوى")
    label_name = model.config.id2label[label_id]
    
    return {"category": label_name, "confidence": score}

if __name__ == "__main__":
    # هذا الجزء سيستخدمه السيرفر لإرسال النص واستلام النتيجة
    if len(sys.argv) > 1:
        text_input = sys.argv[1]
        result = classify(text_input)
        print(json.dumps(result, ensure_ascii=False))
