"""
SentiBank — AraBERT Banking Category Classifier + Embeddings
خدمة FastAPI مخصّصة للنشر على Hugging Face Docker Space.

نقاط النهاية:
  POST /classify  →  { "category": str, "confidence": float }   (الموديل المدرّب v2)
  POST /embed     →  { "embeddings": [[float]], "dim": int }
  GET  /health    →  حالة الخدمة

الموديل المدرّب يُحمَّل من مستودع Hugging Face المحدَّد في متغيّر البيئة MODEL_REPO.
إن لم يوجد، نرجع تلقائياً لتصنيف zero-shot متعدد اللغات.
"""

import os

from fastapi import FastAPI
from pydantic import BaseModel
from transformers import pipeline
from sentence_transformers import SentenceTransformer
import uvicorn

app = FastAPI(title="SentiBank Classifier + Embeddings")

# مستودع الموديل المدرّب على HF (مثال: "buthaina/pib-arabert-classifier")
MODEL_REPO = os.environ.get("MODEL_REPO", "").strip()

# نموذج embeddings متعدد اللغات (384 بُعد) — نفس الموديل المستخدم محلياً للحفاظ على توافق أبعاد المتجهات
EMBED_MODEL_NAME = os.environ.get(
    "EMBED_MODEL_NAME",
    "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
)

BANKING_CATEGORIES = [
    "مشاكل التطبيق", "تأخر التحويلات", "استفسارات الرصيد",
    "إعادة تعيين كلمة المرور", "مشاكل البطاقة", "رسوم غير متوقعة",
    "تحديث البيانات", "ATM", "خدمات إلكترونية", "شكاوى",
    "احتيال", "شركات", "استفسارات عامة",
]

print(f"[Embeddings] Loading {EMBED_MODEL_NAME} ...")
embedder = SentenceTransformer(EMBED_MODEL_NAME)
EMBED_DIM = embedder.get_sentence_embedding_dimension()  # 384

CLASSIFIER_MODE = "zero-shot"
if MODEL_REPO:
    # الموديل المدرّب: أسرع من zero-shot وفئاته مطابقة لفئات النظام حرفياً
    print(f"[Classifier] Loading fine-tuned model from {MODEL_REPO} ...")
    classifier = pipeline(
        "text-classification",
        model=MODEL_REPO,
        tokenizer=MODEL_REPO,
        device=-1,
    )
    CLASSIFIER_MODE = "fine-tuned"
    print(f"[Classifier] Loaded fine-tuned model ({MODEL_REPO}).")
else:
    # fallback: multilingual DeBERTa مدرّب على MNLI + XNLI
    print("[Classifier] MODEL_REPO not set — using zero-shot fallback.")
    classifier = pipeline(
        "zero-shot-classification",
        model="MoritzLaurer/mDeBERTa-v3-base-mnli-xnli",
        device=-1,
    )


class ClassifyRequest(BaseModel):
    text: str


class ClassifyResponse(BaseModel):
    category: str
    confidence: float


@app.post("/classify", response_model=ClassifyResponse)
def classify(req: ClassifyRequest):
    if CLASSIFIER_MODE == "fine-tuned":
        result = classifier(req.text, truncation=True, max_length=64)[0]
        return ClassifyResponse(category=result["label"], confidence=float(result["score"]))

    result = classifier(req.text, BANKING_CATEGORIES, multi_label=False)
    return ClassifyResponse(category=result["labels"][0], confidence=float(result["scores"][0]))


class EmbedRequest(BaseModel):
    texts: list[str]


class EmbedResponse(BaseModel):
    embeddings: list[list[float]]
    dim: int


@app.post("/embed", response_model=EmbedResponse)
def embed(req: EmbedRequest):
    # normalize_embeddings=True → تطبيع للطول حتى يصير تشابه جيب التمام = ضرب نقطي
    vecs = embedder.encode(req.texts, normalize_embeddings=True)
    return EmbedResponse(embeddings=[v.tolist() for v in vecs], dim=EMBED_DIM)


@app.get("/health")
def health():
    return {"status": "ok", "embed_dim": EMBED_DIM, "classifier": CLASSIFIER_MODE}


@app.get("/")
def root():
    return {"service": "SentiBank Classifier + Embeddings", "classifier": CLASSIFIER_MODE}


if __name__ == "__main__":
    # HF Docker Space يتوقّع المنفذ 7860 افتراضياً (يُضبط عبر app_port في README)
    port = int(os.environ.get("PORT", "7860"))
    uvicorn.run(app, host="0.0.0.0", port=port)
