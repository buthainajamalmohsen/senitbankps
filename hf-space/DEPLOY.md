# نشر خدمة Python على Hugging Face Space — دليل خطوة بخطوة

الهدف: نقل موديل التصنيف المدرّب (AraBERT v2) وخدمة الـ embeddings من جهازك إلى
Hugging Face، بحيث تشتغل 24/7 مستقلة عن جهازك.

استبدلي `<USERNAME>` باسم مستخدمك على Hugging Face في كل الأوامر.

---

## 0) تجهيز الأداة (مرة واحدة)

```powershell
pip install -U "huggingface_hub[cli]"
hf auth login
```
الصقي التوكن من: https://huggingface.co/settings/tokens  (اختاري صلاحية **Write**).
> الأمر الجديد اسمه `hf` (وليس `huggingface-cli` القديم). لو ما تعرّف، استخدمي المسار الكامل:
> `C:\Users\lenovo\anaconda3\Scripts\hf auth login`

---

## 1) رفع الموديل المدرّب إلى مستودع موديل على HF

من جذر المشروع `c:\senitbankps`:

```powershell
hf upload <USERNAME>/pib-arabert-classifier ./fine_tuned_pib_model_v2 . --repo-type model
```
- بينشئ المستودع تلقائياً ويرفع الموديل (540 ميغا عبر LFS — بيأخذ شوي حسب النت).
- بعد الرفع تأكدي إنه ظهر على: `https://huggingface.co/<USERNAME>/pib-arabert-classifier`

---

## 2) إنشاء الـ Space (Docker)

1. روحي: https://huggingface.co/new-space
2. الاسم: `sentibank-classifier`
3. **SDK: Docker** → **Blank** (فاضي)
4. Public → Create Space

بعدها ارفعي ملفات الخدمة (من مجلد `hf-space`):

```powershell
hf upload <USERNAME>/sentibank-classifier ./hf-space . --repo-type space
```

---

## 3) ضبط متغيّر الموديل في الـ Space

في صفحة الـ Space → **Settings** → **Variables and secrets** → New variable:
- Name: `MODEL_REPO`
- Value: `<USERNAME>/pib-arabert-classifier`

الـ Space رح يعيد البناء تلقائياً. راقبي تبويب **Logs** لحد ما تشوفي:
`Loaded fine-tuned model` و `Application startup complete`.

---

## 4) اختبار الخدمة

رابط الـ Space بصير: `https://<USERNAME>-sentibank-classifier.hf.space`

```powershell
# فحص الحالة — لازم يرجع "classifier": "fine-tuned"
curl https://<USERNAME>-sentibank-classifier.hf.space/health

# اختبار التصنيف
curl -X POST https://<USERNAME>-sentibank-classifier.hf.space/classify -H "Content-Type: application/json" -d '{\"text\":\"التطبيق ما بفتح معي من الصبح\"}'
```

---

## 5) ربط الـ backend (Render) بالخدمة

في Render → مشروع `senitbankps` → **Environment** → أضيفي متغيّرين:
- `CLASSIFY_URL` = `https://<USERNAME>-sentibank-classifier.hf.space/classify`
- `EMBED_URL`    = `https://<USERNAME>-sentibank-classifier.hf.space/embed`

احفظي → Render بيعيد النشر تلقائياً. بعدها موديلك المدرّب بيشتغل من السحابة،
والجهاز مش لازم يكون شغّال. ✅

> ملاحظة: الخطة المجانية للـ Space بتنام بعد ~48 ساعة خمول، وأول طلب بعد النوم
> بيوقظها (بيأخذ نص دقيقة). كود الـ backend بيتحمّل هاد (مهلة 15 ثانية + fallback).
