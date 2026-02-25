import sys
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from fastapi import FastAPI
from pydantic import BaseModel
import uvicorn

app = FastAPI(title="SenitBankPS Classification API")

# Load model once at startup
print("Loading Model... Please wait...")
model_path = "./fine_tuned_pib_model"
tokenizer = AutoTokenizer.from_pretrained(model_path)
model = AutoModelForSequenceClassification.from_pretrained(model_path)
print("Model loaded successfully!")

class ClassifyRequest(BaseModel):
    text: str

@app.post("/classify")
def classify(request: ClassifyRequest):
    inputs = tokenizer(request.text, return_tensors="pt", truncation=True, max_length=128, padding=True)
    with torch.no_grad():
        outputs = model(**inputs)
    
    # Get highest probability label ID
    probs = torch.nn.functional.softmax(outputs.logits, dim=-1)
    label_id = torch.argmax(probs, dim=-1).item()
    score = probs[0][label_id].item()
    
    # Map to label name
    label_name = model.config.id2label[label_id]
    
    return {"category": label_name, "confidence": score}

if __name__ == "__main__":
    uvicorn.run("classify_api:app", host="0.0.0.0", port=8000, reload=True)
