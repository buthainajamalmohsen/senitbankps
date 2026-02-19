from transformers import pipeline

classifier = pipeline(
    "sentiment-analysis",
    model="CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment"
)

text = "الخدمة اليوم كانت سيئة جداً وبدي أقدم شكوى"

result = classifier(text)

print(result)
