import pandas as pd
from datasets import Dataset
from transformers import AutoTokenizer, AutoModelForSequenceClassification, Trainer, TrainingArguments
import torch
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import os

# 1. تحميل البيانات الفعلية من ملف الـ Dataset
print("Loading dataset...")
df = pd.read_csv("PIB_WhatsApp_Dataset.csv")

# تنظيف البيانات (إزالة الصفوف الفارغة في النص أو الفئة)
df = df.dropna(subset=["Message_Text", "Main_Type"])

# --- تعديل للسرعة: أخذ عينة عشوائية مكونة من 3000 سطر فقط ليكون التدريب سريعاً على الـ CPU ---
if len(df) > 3000:
    print("Sampling 3000 rows for faster CPU training...")
    df = df.sample(3000, random_state=42)

# 2. تحويل الفئات النصية إلى أرقام (Label Encoding)
label_encoder = LabelEncoder()
df["label"] = label_encoder.fit_transform(df["Main_Type"])
num_labels = len(label_encoder.classes_)

print(f"Found {num_labels} unique categories.")
print("Categories:", label_encoder.classes_)

# 3. تقسيم البيانات (استخدام جزء صغير 2000 صف للتجربة السريعة إذا أردت، أو الملف كامل)
# هنا سنستخدم الملف كامل لكن سنأخذ عينة إذا كان الجهاز لا يتحمل
train_texts, val_texts, train_labels, val_labels = train_test_split(
    df["Message_Text"].astype(str).tolist(), 
    df["label"].tolist(), 
    test_size=0.1, 
    random_state=42
)

# 4. التجهيز لـ Hugging Face
train_dataset = Dataset.from_dict({"text": train_texts, "label": train_labels})
val_dataset = Dataset.from_dict({"text": val_texts, "label": val_labels})

tokenizer = AutoTokenizer.from_pretrained("aubmindlab/bert-base-arabertv02")

def tokenize(batch):
    return tokenizer(batch["text"], padding=True, truncation=True, max_length=128)

print("Tokenizing data...")
train_dataset = train_dataset.map(tokenize, batched=True)
val_dataset = val_dataset.map(tokenize, batched=True)

train_dataset.set_format("torch", columns=["input_ids", "attention_mask", "label"])
val_dataset.set_format("torch", columns=["input_ids", "attention_mask", "label"])

# 5. تحميل الموديل بعدد الفئات المكتشفة
model = AutoModelForSequenceClassification.from_pretrained(
    "aubmindlab/bert-base-arabertv02",
    num_labels=num_labels
)

# حفظ خريطة الفئات (Label Mapping) لاستخدامها في السيرفر لاحقاً
id2label = {i: label for i, label in enumerate(label_encoder.classes_)}
label2id = {label: i for i, label in enumerate(label_encoder.classes_)}
model.config.id2label = id2label
model.config.label2id = label2id

training_args = TrainingArguments(
    output_dir="./results",
    num_train_epochs=3,
    per_device_train_batch_size=8,
    per_device_eval_batch_size=8,
    warmup_steps=500,
    weight_decay=0.01,
    logging_dir="./logs",
    eval_strategy="epoch",  # تم التصحيح هنا من evaluation_strategy إلى eval_strategy
    save_strategy="epoch",
    load_best_model_at_end=True
)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_dataset,
    eval_dataset=val_dataset,
)

print("Starting training...")
trainer.train()

# حفظ الموديل النهائي
output_path = "./fine_tuned_pib_model"
model.save_pretrained(output_path)
tokenizer.save_pretrained(output_path)

# حفظ الـ Label Encoder لاستخدامه في البايثون مستقبلاً إذا لزم الأمر
import joblib
joblib.dump(label_encoder, os.path.join(output_path, "label_encoder.joblib"))

print(f"Model and Label Mapping saved to {output_path}")
