# تصحيحات SRS.docx — مطابقة الوثيقة مع الكود الفعلي

تدقيق تم بتاريخ 2026-08-20 بمقارنة `SentiBank_Final.pdf` (v2.0) مع الكود الفعلي في `c:\senitbankps` (server/, src/, supabase/migrations/, hf-space/, modal-service/). كل بند فيه: رقم القسم/الصفحة بالوثيقة، النص الحالي (أو الفكرة)، والتصحيح المطلوب مع الدليل من الكود.

---

## 1. قسم 4.4 (AI Model Architecture) + كل ذكر لـ Gemini 2.0 — أهم تصحيح بالوثيقة كلها

**مكان الظهور:** ص1 (Executive Summary)، ص5، ص8، ص11-12 (Proposed Solution)، ص15-16 (4.4)، ص17-19 (FR1.3, FR1.13, FR1.14)، ص27-29 (UC-B/C/D)، ص39 (TC-D03/D04).

**بالوثيقة:** "Gemini 2.0 (via OpenRouter) to handle audio transcription, OCR, reply suggestions, conversation summaries, and quality evaluation."

**الفعلي (لا يوجد Gemini إطلاقاً بالكود):**
- **تفريغ الصوت:** Groq Whisper (`whisper-large-v3`) — `server/services/mediaService.js` دالة `transcribeAudioWithGroq`.
- **OCR للصور:** موديلات OpenRouter المجانية `nvidia/nemotron-nano-12b-v2-vl:free` و `google/gemma-3-4b-it:free` — `mediaService.js`.
- **الردود المقترحة + الملخصات + التقييم (LLM عام):** Groq (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`) كأساسي، OpenRouter (`openai/gpt-oss-20b:free`, `nvidia/nemotron-3-super-120b-a12b:free`) كـ fallback — `server/services/aiService.js` (`AI_PROVIDERS`).
- اسم "Gemini" الوحيد بالكود هو دالة قديمة `processMediaWithGemini` بـ`mediaService.js:151` — تسمية لم تُحدَّث، مش دليل استخدام فعلي.

**الصياغة المقترحة للاستبدال:** "Groq (Llama 3.3 70B) as the primary LLM for reply suggestions, summaries, and evaluation, with free-tier OpenRouter models as fallback; Groq Whisper (whisper-large-v3) for Palestinian-dialect audio transcription; OpenRouter vision models for OCR."

**ملاحظة تصميمية سيتم سؤالها من اللجنة:** ليش 3 نماذج + Groq مو نموذج رابع؟ الجواب: AraBERT (فئة) وCAMeL-BERT (مشاعر) نماذج مصنّفة محلية/مضبوطة على بيانات البنك، بينما Groq/OpenRouter طبقة LLM عامة للمهام التوليدية (نص حر) — نفس فكرة "3 نماذج متكاملة" بالوثيقة، بس زوّدي مزوّد الـLLM.

---

## 2. FR1.4 (ص17) — عتبة الثقة "Unclassified"

**بالوثيقة:** "If either model's confidence is below 70%, the message shall be flagged as Unclassified and reviewed."

**الفعلي:** العتبة **0.50 (50%)** — مؤكدة بمكانين: `server/services/aiService.js` (`arabertResult.confidence >= 0.50`) و `run_evaluation.cjs` (`const CONFIDENCE_GATE = 0.50;`). ضُبطت تجريبياً على مجموعة تحقق ذهبية (140 رسالة): ثقة ≥0.5 → **91.7% دقة فعلية (88 من 96 رسالة)**، تحتها **45.5% فقط (20 من 44 رسالة)** — أرقام حقيقية محسوبة من `eval_results.json`، راجعي `docs/figures/real_numbers_summary.md` والصورتين `docs/figures/fig_confidence_calibration.png` و`fig_confusion_matrix.png` (دقة AraBERT الإجمالية 77.1% على الـ14 فئة).

**التصحيح:** استبدلي "below 70%" بـ"below 50%" — وإذا بدك تبريرًا بالوثيقة، أضيفي جملة قصيرة إنه الرقم اتضبط تجريبياً على مجموعة تحقق ذهبية (`eval_gold_set.csv`، 140 رسالة).

---

## 3. قسم 4.3.1 (Target Platforms، ص14-15) — بيئة النشر

**بالوثيقة:**
- Backend: "Node.js/Express server, exposed during development through an Ngrok webhook tunnel."
- Local AI Service: "Python/FastAPI server (port 8000)... never leaves the bank's environment."

**الفعلي:**
- Backend: منشور فعلياً على **Render** (`https://senitbankps.onrender.com`) — هذا هو رابط الـwebhook الحقيقي المسجَّل عند Meta، مش ngrok. Ngrok أداة تطوير محلي فقط (خطة مجانية، جلسات مؤقتة).
- خدمة التصنيف (AraBERT): منشورة على **Hugging Face Docker Space** (`hf-space/Dockerfile` + `hf-space/app.py`, بورت 7860 داخل الحاوية) — رابط عام (`CLASSIFY_URL` بمتغيرات البيئة)، مش سيرفر محلي حصري داخل بيئة البنك. الاستضافة المحلية (`server/python/app.py`, بورت **8001** مش 8000) باقية كـ fallback للتطوير فقط.

**التصحيح المقترح للقسم:**
> "Backend: Node.js/Express server, deployed to Render for production (`senitbankps.onrender.com`); Ngrok used only during local development for webhook testing.
> Local AI Service: Python/FastAPI classifier (fine-tuned AraBERT), deployed as a containerized Hugging Face Docker Space for production, with a local fallback service on port 8001 for offline development."

---

## 4. قسم 4.2 (Database، ص14) — أسماء الجداول

| بالوثيقة | التصحيح |
|---|---|
| `analytics_logs` | الاسم الفعلي **`conversation_analytics`** (`supabase/migrations/20260219000000_create_conversation_analytics.sql`) |
| `model_training` | **غير موجود** بقاعدة البيانات ولا بالكود — صفر إشارة له بكل المشروع. احذفيه من قائمة الجداول، أو وضّحي إنه "مقترح مستقبلي غير منفَّذ" |
| — | جداول موجودة فعلياً غير مذكورة بالوثيقة: **`customer_memory`** و **`knowledge_base`** (تدعمان شات بوت RAG أُضيف لاحقاً بالمشروع) |

**FR1.12 (ص18):** "continuous improvement... through a retraining script (train_category.py) executed on labeled synthetic data" — الملف موجود (`train_category_v2.py` هو الفعلي، مش `train_category.py` الأصلي الذي تدرّب على داتاسيت غير قابل للتعلم). بما إنه ما فيه جدول `model_training` يوثّق عمليات إعادة التدريب، خففي الصياغة من "the system shall support continuous improvement... " لشيء أقرب لـ"a manual retraining workflow exists via `train_category_v2.py`, run on demand rather than tracked automatically."

---

## 5. قسم 3.2 / RBAC (ص12) — تدفق موافقة المستخدمين الجدد

الوثيقة ما بتذكر تفاصيل الموافقة، بس هاي نقطة يتوقع سؤال عنها باللجنة عن RBAC:

- عمود `profiles.status` (`pending`/`active`/`rejected`) أُضيف لاحقاً (`20260630000001_user_approval_system.sql`) لضبط موافقة الأدمن على الموظفين الجدد قبل ظهورهم/تفعيلهم بالتوجيه التلقائي (`routingService.js` يستبعد غير `active`).
- عند إضافة الأدمن لعضو جديد يدوياً (`TeamManagement.tsx`)، الكود يعتمد على `setTimeout` قصير لانتظار تريغر قاعدة البيانات قبل ضبط الدور والحالة النهائية — نقطة تستاهل تجهيز جواب جاهز لو انسألتي عنها، مش بالضرورة تعديل بالوثيقة نفسها.
- **جدير بالذكر:** الأدوار تطوّرت عبر ميجريشنين من `admin/supervisor/agent` إلى `admin/manager/employee` النهائي — القيم النهائية مطابقة تماماً لما بالوثيقة (5.1.3، UI2.5).

---

## 6. FR1.14 / UC Evaluate Conversation (ص18، 29) — Auto-Evaluation

**بالوثيقة:** ميزة واحدة موحّدة، الأدمن/المدير يضغط زر فيطلع "10-point quality score, strengths, and improvement points" واحد لكل محادثة.

**الفعلي (3 مسارات، ليست ميزة واحدة تماماً):**
1. **المسار الرسمي الحالي** (`reviewController.createReview` + `employeePerformanceService.js`): سكور موزون حتمي 0-100 (CSAT 35% + تقييم مشرف 25% + تقييم AI 15% + التزام SLA 15% + نسبة الحل 10%) يُقسم على 10 لعرضه كسكور من 10، بالإضافة لنص AI وصفي (سرد فقط، ممنوع عليه اختراع رقم) — هذا يطابق روح الوثيقة الأقرب.
2. **مسار legacy لسا موصول** (`whatsappController.handleEvaluation` عبر `POST /api/evaluate-conversation`): LLM يخترع درجة من 10 مباشرة بدون rubric ثابت — يستاهل حذفه أو توضيح إنه غير مستخدم بالواجهة الحالية قبل تسليم الكود.
3. **تقييم تلقائي منفصل** (`ratingService.evaluateConversationWithAI`): من 1-5 تلقائياً عند إغلاق كل محادثة، يُخزَّن بعمود `conversations.ai_rating` (مش بجدول `evaluations`) — أحد مكوّنات السكور الموزون بالمسار الرسمي، مش ميزة منفصلة بالوثيقة.

**التصحيح المقترح:** وضّحي بالوثيقة إنه الـ"10-point quality score" هو ناتج معادلة موزونة من مصادر تقييم متعددة حقيقية (CSAT من العميل، تقييم مشرف يدوي، تقييم AI تلقائي، الالتزام بالـSLA، نسبة الحل) — مش رقم يولّده LLM حر بضغطة زر واحدة. هذا أقوى فعلياً من الوصف الأصلي (بيانات حقيقية موزونة بدل "AI يخترع رقم") — نقطة قوة لعرضها باللجنة، بس لازم يتطابق النص.

---

## 7. أشياء مطابقة 100% — لا تحتاج أي تعديل

- **الردود المقترحة بالذكاء الاصطناعي** (FR1.13، UC 5.4.4): 3 اقتراحات بالضبط، مبنية على آخر 5 رسائل — `aiService.js generateSuggestedReplies`، `messages.slice(-5)`. ✅ مطابق تماماً.
- **التوجيه المتوازن للمحادثات (Load-Balanced Auto-Routing)** (FR1.15): `routingService.js` يعيّن أقل موظف حملاً (محادثات مفتوحة) من الموظفين النشطين فقط. ✅ مطابق تماماً.
- **تصدير CSV** (FR1.9، UC 5.4.8): من الفرونت إند فقط، بدون endpoint خلفي — بالضبط زي الوصف بالوثيقة. ✅.
- **التنبيهات اللحظية عبر Supabase Realtime** (FR1.5، UC2.6): قناة `notifications-realtime`، `postgres_changes` على جدول `notifications`، تُطلق عند اكتشاف احتيال أو مشاعر سلبية. ✅ مطابق تماماً.
- **صفحات الفوتر القانونية** (خصوصية/شروط/دعم): روابط حقيقية (`/privacy`, `/terms`, `/support`) مع صفحات فعلية بـ`src/pages/legal/`، مش `href="#"`. ✅.
- **RoleGate / ProtectedRoute والأدوار الثلاثة** (5.1.3، UI2.5): موجودة وتُستخدم فعلياً، القيم النهائية `admin/manager/employee` مطابقة. ✅.
- **قناة الواتساب Meta Cloud API** (وليس Twilio): الـwebhook الفعلي الوحيد الموصول هو `metaWhatsappController.js` عبر `/webhook/whatsapp`. ✅ مطابق للوثيقة تماماً.

---

## 8. ملاحظة كود لا تخص نص الوثيقة (تنظيف قبل التسليم فقط)

- **كود Twilio ميت:** `handleTwilioWebhook` بـ`whatsappController.js` و`twilioValidator.js` موجودان بالمشروع (وبـ`package.json` كـ dependency فعلي) لكن غير موصولين بأي route حقيقي، والتحقق من التوقيع بـ`twilioValidator.js` معلَّق بالكامل (`// Bypassing for dev/demo`). موثّق فعلاً بـ`docs/defense-technical-questions.md` كنقطة توضيح جاهزة لو سُئلتِ ليش Twilio موجود بالـpackage.json.
- **ملف `bertService.js` غير مستخدم:** تطبيق مكرر قديم لاستدعاء CAMeL-BERT، لا يُستدعى من أي مكان بالمشروع — كود ميت يمكن حذفه بأمان.
