FROM python:3.11-slim

# مستخدم غير root (Hugging Face Spaces يشغّل الحاوية بـ uid 1000)
RUN useradd -m -u 1000 user
USER user
ENV PATH="/home/user/.local/bin:$PATH"
# مجلد كاش قابل للكتابة لموديلات Hugging Face
ENV HF_HOME="/home/user/.cache/huggingface"

WORKDIR /app

# torch نسخة CPU فقط (أخف بكثير وأسرع بناءً — لا نحتاج CUDA على الـ Space المجاني)
RUN pip install --no-cache-dir --user torch --index-url https://download.pytorch.org/whl/cpu

COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir --user -r requirements.txt

COPY --chown=user app.py .

# HF Space يستمع على المنفذ 7860
EXPOSE 7860
CMD ["python", "app.py"]
