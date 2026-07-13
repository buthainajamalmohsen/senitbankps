"""
SentiBank — خدمة التصنيف + embeddings على Modal.com (serverless).

تحمّل الموديل المدرّب (AraBERT v2) من Hugging Face وتقدّم نفس نقاط النهاية
المتوقّعة من الـ backend:
  POST /classify  { "text": str }        -> { "category": str, "confidence": float }
  POST /embed     { "texts": [str] }     -> { "embeddings": [[float]], "dim": int }
  GET  /health

النشر:  modal deploy modal-service/classifier.py
"""

import modal

MODEL_REPO = "buthainamohsen/pib-arabert-classifier"
EMBED_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"


def _download_models():
    """يُنفَّذ وقت بناء الصورة: يخبّئ الموديلات جوّا الـ image لإقلاع سريع."""
    from transformers import pipeline
    from sentence_transformers import SentenceTransformer

    pipeline("text-classification", model=MODEL_REPO, tokenizer=MODEL_REPO)
    SentenceTransformer(EMBED_MODEL)


image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install(
        "fastapi[standard]",
        "transformers>=4.40.0",
        "torch",
        "sentence-transformers>=2.7.0",
        "sentencepiece",
    )
    .run_function(_download_models)
)

app = modal.App("sentibank-classifier", image=image)


@app.function(
    # يضل الكونتينر صاحي 5 دقائق بعد آخر طلب (يقلّل البرود بين الطلبات المتقاربة)
    scaledown_window=300,
    # سقف الطلبات المتزامنة على نفس الكونتينر
    max_containers=1,
)
@modal.concurrent(max_inputs=10)
@modal.asgi_app()
def web():
    from fastapi import FastAPI
    from pydantic import BaseModel
    from transformers import pipeline
    from sentence_transformers import SentenceTransformer

    classifier = pipeline(
        "text-classification", model=MODEL_REPO, tokenizer=MODEL_REPO, device=-1
    )
    embedder = SentenceTransformer(EMBED_MODEL)
    embed_dim = embedder.get_sentence_embedding_dimension()

    api = FastAPI(title="SentiBank Classifier (Modal)")

    class ClassifyRequest(BaseModel):
        text: str

    class EmbedRequest(BaseModel):
        texts: list[str]

    @api.post("/classify")
    def classify(req: ClassifyRequest):
        result = classifier(req.text, truncation=True, max_length=64)[0]
        return {"category": result["label"], "confidence": float(result["score"])}

    @api.post("/embed")
    def embed(req: EmbedRequest):
        vecs = embedder.encode(req.texts, normalize_embeddings=True)
        return {"embeddings": [v.tolist() for v in vecs], "dim": embed_dim}

    @api.get("/health")
    def health():
        return {"status": "ok", "classifier": "fine-tuned", "embed_dim": embed_dim}

    @api.get("/")
    def root():
        return {"service": "SentiBank Classifier + Embeddings (Modal)"}

    return api
