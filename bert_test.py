from transformers import pipeline

classifier = pipeline(
    "sentiment-analysis",
    model="CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment"
)

text = """
Customer: السلام عليكم
Customer: هل التمويل شامل تأمين إسلامي؟
Agent: نعم، يشترط تأمين إسلامي معتمد.
Customer: شكراً على تعاونكم
Agent: هل يمكنني مساعدتك بشيء آخر؟
"""

result = classifier(text)

print(result)
