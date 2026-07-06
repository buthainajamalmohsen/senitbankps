"""
AraBERT Banking Category Classification Server
Endpoint: POST /classify  →  { "category": str, "confidence": float }

يفضَّل النموذج المدرَّب محلياً (fine_tuned_pib_model_v2 — AraBERT مدرّب على رسائل
مولّدة بفئات النظام نفسها عبر train_category_v2.py). إن لم يوجد، نرجع تلقائياً
لتصنيف zero-shot متعدد اللغات (MoritzLaurer/mDeBERTa-v3-base-mnli-xnli).
"""

from pathlib import Path

from fastapi import FastAPI
from pydantic import BaseModel
from transformers import pipeline
from sentence_transformers import SentenceTransformer
import uvicorn

app = FastAPI(title="AraBERT Banking Classifier + Embeddings")

# مجلد النموذج المدرّب في جذر المشروع (app.py يعيش في server/python/)
FINE_TUNED_PATH = Path(__file__).resolve().parents[2] / "fine_tuned_pib_model_v2"

# ── نموذج embeddings متعدد اللغات (384 بُعد) — جيد جداً للعربية وسريع على CPU ──
EMBED_MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
embedder = SentenceTransformer(EMBED_MODEL_NAME)
EMBED_DIM = embedder.get_sentence_embedding_dimension()  # 384

BANKING_CATEGORIES = [
    "مشاكل التطبيق",
    "تأخر التحويلات",
    "استفسارات الرصيد",
    "إعادة تعيين كلمة المرور",
    "مشاكل البطاقة",
    "رسوم غير متوقعة",
    "تحديث البيانات",
    "ATM",
    "خدمات إلكترونية",
    "شكاوى",
    "احتيال",
    "شركات",
    "استفسارات عامة",
]

CLASSIFIER_MODE = "zero-shot"
if FINE_TUNED_PATH.is_dir():
    # النموذج المدرّب: أسرع بكثير من zero-shot وفئاته مطابقة لفئات النظام حرفياً
    classifier = pipeline(
        "text-classification",
        model=str(FINE_TUNED_PATH),
        tokenizer=str(FINE_TUNED_PATH),
        device=-1,
    )
    CLASSIFIER_MODE = "fine-tuned"
    print(f"[Classifier] Loaded fine-tuned model from {FINE_TUNED_PATH}")
else:
    # Zero-shot fallback: multilingual DeBERTa fine-tuned on MNLI + XNLI
    classifier = pipeline(
        "zero-shot-classification",
        model="MoritzLaurer/mDeBERTa-v3-base-mnli-xnli",
        device=-1,  # CPU; change to 0 if CUDA GPU available
    )
    print("[Classifier] Fine-tuned model not found — using zero-shot fallback.")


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


if __name__ == "__main__":
    # بورت 8001 لتفادي التعارض مع مشاريع أخرى قد تستخدم 8000
    uvicorn.run(app, host="0.0.0.0", port=8001)
