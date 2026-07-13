---
title: SentiBank Classifier
emoji: 🏦
colorFrom: green
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

# SentiBank — Classifier + Embeddings

خدمة FastAPI تخدم موديل تصنيف الفئات البنكية المدرّب (AraBERT v2) و embeddings البحث الدلالي.

## نقاط النهاية
- `POST /classify` — `{ "text": "..." }` → `{ "category": str, "confidence": float }`
- `POST /embed` — `{ "texts": ["...", "..."] }` → `{ "embeddings": [[...]], "dim": 384 }`
- `GET /health` — حالة الخدمة والوضع (fine-tuned / zero-shot)

## متغيّرات البيئة (تُضبط من Settings ← Variables and secrets في الـ Space)
- `MODEL_REPO` — مستودع الموديل المدرّب على HF (مثال: `buthaina/pib-arabert-classifier`). إن لم يُضبط تعمل الخدمة بوضع zero-shot.
- `EMBED_MODEL_NAME` — (اختياري) اسم موديل الـ embeddings، الافتراضي `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`.
