"""
AraBERT Banking Category Classification Server
Endpoint: POST /classify  →  { "category": str, "confidence": float }

Since fine-tuned AraBERT is not yet available, we use zero-shot classification
with aubmindlab/bert-base-arabertv02 as the feature extractor via a multilingual
zero-shot model (MoritzLaurer/mDeBERTa-v3-base-mnli-xnli).
"""

from fastapi import FastAPI
from pydantic import BaseModel
from transformers import pipeline
from sentence_transformers import SentenceTransformer
import uvicorn

app = FastAPI(title="AraBERT Banking Classifier + Embeddings")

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

# Zero-shot classifier: multilingual DeBERTa fine-tuned on MNLI + XNLI
# Works well on Arabic text without task-specific fine-tuning
classifier = pipeline(
    "zero-shot-classification",
    model="MoritzLaurer/mDeBERTa-v3-base-mnli-xnli",
    device=-1,  # CPU; change to 0 if CUDA GPU available
)


class ClassifyRequest(BaseModel):
    text: str


class ClassifyResponse(BaseModel):
    category: str
    confidence: float


@app.post("/classify", response_model=ClassifyResponse)
def classify(req: ClassifyRequest):
    result = classifier(req.text, BANKING_CATEGORIES, multi_label=False)
    top_label = result["labels"][0]
    top_score = float(result["scores"][0])
    return ClassifyResponse(category=top_label, confidence=top_score)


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
    return {"status": "ok", "embed_dim": EMBED_DIM}


if __name__ == "__main__":
    # بورت 8001 لتفادي التعارض مع مشاريع أخرى قد تستخدم 8000
    uvicorn.run(app, host="0.0.0.0", port=8001)
