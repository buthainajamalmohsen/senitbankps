# -*- coding: utf-8 -*-
"""
تدريب مصنّف الفئات البنكية v2 — AraBERT على الداتاسيت المولّد.

الفرق عن train_category.py القديم:
- داتا قابلة للتعلم فعلاً (pib_training_data_v2.csv بدل الملف القديم ذي الـ8 جمل المكررة).
- فئات مطابقة حرفياً لفئات النظام (VALID_CATEGORIES في aiService) — بلا حاجة لأي ترجمة.
- قياس حقيقي: accuracy وmacro-F1 وتقرير تفصيلي لكل فئة (القديم ما قاس إلا الخسارة).
- الناتج: ./fine_tuned_pib_model_v2

التشغيل: python train_category_v2.py
"""
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

import numpy as np
import pandas as pd
from datasets import Dataset
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, classification_report
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    Trainer,
    TrainingArguments,
)

BASE_MODEL = "aubmindlab/bert-base-arabertv02"
DATA_PATH = "pib_training_data_v2.csv"
OUTPUT_PATH = "./fine_tuned_pib_model_v2"

print("Loading dataset...")
df = pd.read_csv(DATA_PATH)
df = df.dropna(subset=["text", "label"])
df["text"] = df["text"].astype(str).str.strip()
df = df[df["text"].str.len() >= 3].drop_duplicates(subset=["text"])

labels = sorted(df["label"].unique())
label2id = {l: i for i, l in enumerate(labels)}
id2label = {i: l for l, i in label2id.items()}
df["label_id"] = df["label"].map(label2id)

print(f"{len(df)} samples, {len(labels)} categories:")
print(df["label"].value_counts().to_string())

# تقسيم مع الحفاظ على نسب الفئات (stratify) — مهم مع فئات غير متساوية
train_texts, val_texts, train_labels, val_labels = train_test_split(
    df["text"].tolist(),
    df["label_id"].tolist(),
    test_size=0.15,
    random_state=42,
    stratify=df["label_id"].tolist(),
)

tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)

def tokenize(batch):
    # الرسائل قصيرة — 64 توكن كافية وتسرّع التدريب على المعالج
    return tokenizer(batch["text"], padding=True, truncation=True, max_length=64)

train_ds = Dataset.from_dict({"text": train_texts, "label": train_labels}).map(tokenize, batched=True)
val_ds = Dataset.from_dict({"text": val_texts, "label": val_labels}).map(tokenize, batched=True)
train_ds.set_format("torch", columns=["input_ids", "attention_mask", "label"])
val_ds.set_format("torch", columns=["input_ids", "attention_mask", "label"])

model = AutoModelForSequenceClassification.from_pretrained(
    BASE_MODEL,
    num_labels=len(labels),
    id2label=id2label,
    label2id=label2id,
)

def compute_metrics(eval_pred):
    logits, y_true = eval_pred
    y_pred = np.argmax(logits, axis=-1)
    return {
        "accuracy": accuracy_score(y_true, y_pred),
        "f1_macro": f1_score(y_true, y_pred, average="macro"),
    }

training_args = TrainingArguments(
    output_dir="./results_v2",
    num_train_epochs=4,
    per_device_train_batch_size=16,
    per_device_eval_batch_size=32,
    learning_rate=3e-5,
    # إحماء قصير (~10% من الخطوات) بدل 500 خطوة ثابتة — القديم كان يقضي نصف التدريب في الإحماء
    warmup_steps=30,
    weight_decay=0.01,
    logging_steps=25,
    eval_strategy="epoch",
    save_strategy="epoch",
    load_best_model_at_end=True,
    metric_for_best_model="f1_macro",
    greater_is_better=True,
    save_total_limit=2,
    report_to=[],
)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_ds,
    eval_dataset=val_ds,
    processing_class=tokenizer,
    compute_metrics=compute_metrics,
)

print("Starting training...")
trainer.train()

print("\n=== Final evaluation ===")
metrics = trainer.evaluate()
for k, v in metrics.items():
    print(f"{k}: {v}")

# تقرير تفصيلي لكل فئة — أهم مخرجات التوثيق لمشروع التخرج
preds = trainer.predict(val_ds)
y_pred = np.argmax(preds.predictions, axis=-1)
print("\n=== Per-category report ===")
print(classification_report(val_labels, y_pred, target_names=labels, digits=3, zero_division=0))

model.save_pretrained(OUTPUT_PATH)
tokenizer.save_pretrained(OUTPUT_PATH)
print(f"\nSaved to {OUTPUT_PATH}")
