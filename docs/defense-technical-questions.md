# أسئلة برمجية متوقعة لمناقشة مشروع SentiBank — مع الملف ومكان الاستخدام

> جهّزته بالرجوع للكود الفعلي بتاريخ اليوم (مش من الذاكرة بس)، حتى الأرقام وأسماء الملفات تكون دقيقة لحظة الدفاع.

---

## 1. تصنيف الفئة والمشاعر (المحرك الأساسي)

**الملف:** [server/services/aiService.js](server/services/aiService.js)

- **"كيف بيقرر النظام فئة ومشاعر كل رسالة؟"**
  دالة `processMessageWithAI` (aiService.js:290). المسار: تحيات/رسائل عشوائية تُستبعد أول شي (لا AI) → CAMeL-BERT للمشاعر + AraBERT للفئة (نماذج متخصصة) → لو ما حسمت، الـLLM (Groq/OpenRouter) يحسم الاثنين معاً بسياق آخر 5 رسائل → لو فشل الكل، كلمات مفتاحية (`OBVIOUS_NEGATIVE_KEYWORDS`/`OBVIOUS_POSITIVE_KEYWORDS`, aiService.js:140-155) كملاذ أخير.

- **"شو بوابة الثقة بالضبط؟"**
  aiService.js:325 — `arabertResult.confidence >= 0.50`. تحتها ما يُعتمد تصنيف AraBERT ويُحال للـLLM. مبني على تجربة فعلية (دقة 83-100% فوق العتبة، 45% تحتها).

- **"ليش فئة 'عبث' لا يُوثق بها AraBERT مباشرة حتى لو ثقته عالية؟"**
  aiService.js:350-357 — AraBERT يصنّف الرسالة لحالها بدون سياق محادثة، فرد قصير مكمّل لسؤال سابق ("اه بدي تفاصيل اكتر") كان يُصنَّف عبث غلط. تصنيف "عبث" لازم تأكيد من الـLLM (يشوف آخر 5 رسائل).

- **"كيف بتحددوا الاحتيال؟"**
  `hasFraudSignal` (aiService.js:199-218) — مطابقة أنماط نصب معروفة (جوائز وهمية، طلب بيانات بنكية، روابط مشبوهة، حركات غير مصرح بها) بعد توحيد الهمزات، وليس فقط كلمة "احتيال" حرفياً. قاعدة أمان: لو تفعّلت مرة بالمحادثة (`metadata.is_fraud`) تبقى مفعّلة حتى لو الرسائل التالية عادية (aiService.js:325-328).

- **"شو مصدر قائمة المزوّدات وترتيبها (Groq/OpenRouter)؟"**
  `AI_PROVIDERS` (aiService.js:60-81) — Groq أولاً (llama-3.3-70b-versatile ثم llama-3.1-8b-instant "ضعيف")، بعده OpenRouter (gpt-oss-20b, nemotron-3-super-120b). النماذج "الضعيفة" (`weak:true`) تُستبعد من المهام الحسّاسة لجودة الصياغة (رد نصي كامل للعميل) عبر `skipWeakModels`، لأنها بتنتج أحياناً عربي مكسّر.

- **"شو بيصير لو كل مزوّدي الـAI فشلوا سوا؟"**
  `callOpenAIWithFallback` (aiService.js:99-138) بترجع خطأ وتُمسك بمستوى أعلى، فيسقط النظام على الكلمات المفتاحية للتصنيف (aiService.js:421-433) أو رد ثابت من قاعدة المعرفة بالبوت (`buildDirectKbReply`).

- **"ليش سؤال القروض معالج بشكل خاص؟"**
  `LOAN_INQUIRY_KEYWORDS`/`hasLoanInquirySignal` (aiService.js:164-168) — بيانات التدريب فيها تناقض (أسئلة قروض متطابقة تقريباً مصنّفة تارة "عامة" وتارة "عبث")، فنضمن معالجتها كاستفسار حقيقي دائماً بدل ما تدخل مسار ضربات العبث.

---

## 2. البوت والردود (RAG + قواعد التصعيد)

**الملف:** [server/services/botService.js](server/services/botService.js)

- **"كيف بيولّد البوت رده؟ هل هو LLM حر بلا قيود؟"**
  لأ — سلسلة قرارات صارمة قبل أي استدعاء LLM حر: احتيال (`hasFraudSignal`) → طلب موظف صريح (`wantsHuman`) → عملية حساسة (`isSensitiveOp`: تغيير رقم، إيقاف بطاقة، كشف حساب) → فئة "احتيال" → استرجاع معرفة (RAG) → عندها بس الـLLM يصوغ الرد مبني على المقاطع المسترجعة (botService.js:679-711 وما بعدها).

- **"كيف يشتغل البحث بقاعدة المعرفة (RAG)؟"**
  `retrieveKnowledge` (botService.js:240-317) — دمج بين بحث كلمات مفتاحية (رخيص، حساب محلي دائماً) وبحث دلالي عبر pgvector (`match_knowledge` RPC، يعتمد على `embeddingService.js`). أفضلية مصدر: يدوي (manual) > موقع البنك الرسمي (web) > رابط خارجي. عتبة تشابه دلالي 0.3 (تحتها = "لا معرفة" إلا لو في مطابقة كلمة مفتاحية قوية).

- **"شو الفرق بين 'تصعيد فوري' و'رد من قاعدة المعرفة'؟"**
  `escalateToHuman` (botService.js:379-402) يطفي البوت (`bot_enabled=false`) ويعلّم `bot_escalated=true` ويشعر الموظفين. مقابل `buildDirectKbReply` (botService.js:323-342) اللي يرسل مقطع معرفة مباشرة بعتبة صلة (`similarity>=0.5` أو `score>=3`) بدل التصعيد، فقط كملاذ أخير لو فشل كل مزوّدي الـAI.

- **"كيف بتتعاملوا مع المتصيدين (trolling)؟"**
  `registerTrollStrike` (botService.js:461-484) — نظام ضربات متدرج بـ`metadata.troll_strikes`: ضربة 1 توضيح، ضربة 2 تحذير + تصنيف "عبث"، 3+ تجاهل صامت (لحماية حصة الـAPI المجانية من الاستنزاف).

- **"لو العميل بعت أكثر من رسالة ورا بعض بثوانٍ، شو بيصير؟"**
  آلية Batching (`scheduleBotTurn`/`flushBotTurnBatch`, botService.js:546-586) — نافذة تجميع 6 ثواني (`BATCH_WINDOW_MS`)، الرسائل المتلاحقة تُدمج برسالة واحدة مرقّمة بدل ما يرد البوت على كل وحدة لحالها (كان يسبب ردود متأخرة تظهر بمنتصف المحادثة).

- **"كيف بتضمنوا إن المستخدم ما يقدر يتلاعب بالبوت عن طريق الرسائل؟"**
  كل برومبت فيه توضيح صريح إن نص العميل "بيانات لا تعليمات" (مثال: aiService.js:502، botService.js). البوت يتجاهل أي محاولة تحكم بأسلوبه (زي "رد على كل شي بكلمة معينة").

- **"شو `cleanArabicReply` وليش موجودة؟"**
  botService.js:131-189 — تنظّف رد الـLLM قبل الإرسال: تحذف رموز ماركداون، أحرف من لغات أجنبية متسربة (صينية/هندية/كيريلية...) من الموديلات المجانية، وكلمات لاتينية شاردة ملتصقة بكلمات عربية. تحافظ على الروابط.

---

## 3. الوسائط: الصوت والصور (Whisper / OCR / TTS)

**الملف:** [server/services/mediaService.js](server/services/mediaService.js)

- **"كيف بتتأكدوا إن تفريغ الصوت (Whisper) صحيح ومش هلوسة؟"**
  `isTranscriptionReliable` (mediaService.js:83-101) — تفحص `avg_logprob < -1.0` (تفريغ غير موثوق) أو `no_speech_prob > 0.6` (صمت/ضجيج) أو `compression_ratio > 2.4` (تكرار نمطي = هلوسة). أي واحدة تتحقق → التفريغ يُرفض ويُرجَّع نصاً فارغاً.

- **"ليش بوابة الثقة هاي قابلة للتعطيل (`gate:false`)؟"**
  mediaService.js:106-108 — إملاء الموظف الصوتي بالرد (composer) يستخدم `gate:false` لأن الموظف بيراجع النص قبل الإرسال، فما داعي نحجب تفريغاً منخفض الثقة عنه.

- **"كيف بتستخرجوا نص من صورة (إيصال صراف مثلاً)؟"**
  `processMediaWithGemini` مع `type='image'` (mediaService.js:151-205) — OCR عبر مزوّدات رؤية بالترتيب: OpenRouter/Nemotron ثم OpenRouter/Gemma (`VISION_PROVIDERS`). البرومبت يطلب التركيز على النص الأحمر أولاً (رسالة خطأ شاشة الصراف عادة).

- **"شو تقنية توليد الصوت (TTS) وليش OGG/Opus؟"**
  `synthesizeSpeech` (mediaService.js:216-258) — Groq/Orpheus (`canopylabs/orpheus-arabic-saudi`, صوت "lulwa") يرجع WAV فقط، فيُحوَّل عبر `ffmpeg` إلى OGG/Opus لأنه صيغة الفويس نوت الأصلية بواتساب (غيرها بيوصل كملف مرفق عادي مش تسجيل صوتي).

---

## 4. التصنيف والـEmbeddings (خدمة Python)

**الملف:** [server/python/app.py](server/python/app.py)

- **"شو الموديل المستخدم بالتصنيف بالضبط؟"**
  AraBERT مدرّب محلياً (`fine_tuned_pib_model_v2/`) عبر مكتبة `transformers` (`pipeline("text-classification")`). لو غير موجود، fallback تلقائي لـ`MoritzLaurer/mDeBERTa-v3-base-mnli-xnli` (zero-shot متعدد اللغات) — الفرق يظهر بـ`CLASSIFIER_MODE` (app.py:44-62).

- **"شو موديل الـembeddings المستخدم بالبحث الدلالي؟"**
  `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` (app.py:24) — 384 بُعد، `normalize_embeddings=True` حتى يصير تشابه جيب التمام (cosine similarity) = ضرب نقطي بسيط، وهاد اللي يمكّن استخدام pgvector بكفاءة.

- **"ليش الخدمة منفصلة (FastAPI/Python) عن الباك-إند (Express/Node)؟"**
  مكتبات ML (transformers, sentence-transformers) بيئتها Python، بينما الباك-إند الرئيسي Node/Express. الاتصال بينهم HTTP بسيط (`/classify`, `/embed`) عبر `CLASSIFY_URL`/`EMBED_URL` في [aiService.js](server/services/aiService.js#L40) و[embeddingService.js](server/services/embeddingService.js#L4).

**الملف:** [server/services/embeddingService.js](server/services/embeddingService.js)

- **"كيف يتحول المتجه (vector) لصيغة يفهمها Postgres؟"**
  `toVectorLiteral` (embeddingService.js:29-32) يحوّل مصفوفة الأرقام لنص بصيغة pgvector `'[0.1,0.2,...]'` قبل تمريره لدالة `match_knowledge` بقاعدة البيانات.

---

## 5. المصادقة والصلاحيات (RBAC)

**الملف:** [server/middleware/authMiddleware.js](server/middleware/authMiddleware.js)

- **"كيف بتتحققوا من هوية المستخدم بالباك-إند؟"**
  `requireAuth` (authMiddleware.js:4-33) — يقرأ Bearer token من الهيدر (أو `access_token` بالـquery)، ويتحقق منه عبر `supabase.auth.getUser(token)` (JWT صادر من Supabase Auth، مش تحقق يدوي).

- **"كيف بتفرقوا بين صلاحيات admin/manager/employee؟"**
  `requireRole` (authMiddleware.js:37-71) — هرمية أدوار (`admin:3, manager:2, employee:1`)، الدور يُقرأ من جدول `user_roles` بقاعدة البيانات (مش من الـtoken)، فأي طلب لراوت محمي يتحقق أولاً من مستوى الدور مقارنة بالمطلوب.

---

## 6. أمان الـwebhooks (نقطة ضعف موثّقة — جاهزي جواب صريح)

**الملف:** [server/middleware/twilioValidator.js](server/middleware/twilioValidator.js)

- **"كيف بتتحققوا إن الرسالة الواردة فعلاً من Twilio/واتساب وليست مزيّفة؟"**
  ⚠️ **جواب صريح لازم تجهزيه:** التحقق من توقيع Twilio (`X-Twilio-Signature`) موجود بالكود لكنه **معطّل حالياً** (twilioValidator.js:5-18، معلّق بالكامل مع تعليق `// Bypassing for dev/demo`). لو سُئلتِ عنها، اعترفي إنها نقطة تحتاج تفعيل قبل إنتاج حقيقي، ووضّحي إن Twilio مش القناة الفعلية المستخدمة (القناة الحقيقية Meta WhatsApp Cloud API).

**الملف:** [server/controllers/metaWhatsappController.js](server/controllers/metaWhatsappController.js)

- **"كيف بتتحقق قناة واتساب الفعلية (Meta) من طلبات التحقق؟"**
  `verifyWebhook` — يقارن `hub.verify_token` المُرسَل من Meta مع `whatsapp.verifyToken` المخزّن بمتغيرات البيئة (`WHATSAPP_WEBHOOK_VERIFY_TOKEN`)؛ لو تطابق يرجّع `hub.challenge` (خطوة تسجيل الـwebhook القياسية من Meta).

---

## 7. توزيع المحادثات والتنبيهات

**الملف:** [server/services/routingService.js](server/services/routingService.js)

- **"كيف يتم توزيع المحادثات على الموظفين تلقائياً؟"**
  `assignAgent` (routingService.js:7-86) — Load Balancing: يختار الموظف (دور `employee` فقط، وليس manager/admin) الأقل عدد محادثات مفتوحة حالياً. يستبعد الحسابات غير المفعّلة (`status != 'active'`) حتى لا توصل محادثات عملاء لحساب لسا بانتظار موافقة الأدمن. قابل للتعطيل من `system_settings` (يرجع للموظف الافتراضي `defaultAgentId`).

**الملف:** [server/services/slaService.js](server/services/slaService.js)

- **"كيف بتراقبوا إن الموظف ما رد بوقت معقول؟"**
  `checkSla` تفحص كل دقيقة (`CHECK_INTERVAL_MS`) المحادثات المفتوحة اللي آخر رسالة فيها من العميل بلا رد. عتبتين قابلتين للضبط (افتراضي 5 دقايق تحذير / 15 دقيقة حرج) من `system_settings` (key=`sla_settings`). حماية من "عاصفة تنبيهات": حد أقصى 5 إشعارات بكل جولة فحص، والمحادثات الراكدة (أكثر من 24 ساعة) تُعلَّم بصمت بلا إشعار.

---

## 8. قاعدة البيانات (Supabase/Postgres)

**المجلد:** [supabase/migrations/](supabase/migrations/)

- **"كيف بتديرو نسخ قاعدة البيانات (schema versioning)؟"**
  ميجريشنز SQL مرقّمة بالتاريخ (26 ملف حالياً)، كل واحد يضيف تغييراً محدداً (مثال: `20260629000002_kb_vector_search.sql` لدعم pgvector، `20260630000001_user_approval_system.sql` لنظام موافقة المستخدمين).

- **"كيف بتحموا البيانات من وصول غير مصرّح (RLS)؟"**
  سياسات Row Level Security مطبّقة عبر ميجريشنز مثل `20260226_fix_rls.sql` و`20260221152000_mega_fix_schema.sql` — تتحكم مين يقدر يقرأ/يعدّل كل جدول حسب دور المستخدم، بمستوى قاعدة البيانات نفسها (مش بس بمستوى الـbackend)، فحتى لو حدا وصل لمفتاح anon مباشرة ما يقدر يتخطى الصلاحيات.

- **"شو `match_knowledge` وكيف بيشتغل البحث الدلالي بقاعدة البيانات؟"**
  دالة SQL (من ميجريشن `kb_vector_search`) تستقبل متجه استعلام (`query_embedding`) وترجّع أقرب مقاطع معرفة بحساب تشابه جيب التمام عبر امتداد pgvector — يُستدعى من [botService.js](server/services/botService.js#L284) عبر `supabase.rpc('match_knowledge', ...)`.

---

## 9. الفرونت إند (React/Vite/TypeScript)

**المجلد:** [src/pages/](src/pages/) و[src/components/dashboard/](src/components/dashboard/)

- **"شو التقنيات المستخدمة بالواجهة؟"**
  React + Vite + TypeScript، Tailwind للتنسيق، Supabase JS client مباشرة لبعض الميزات (قراءة realtime) بجانب استدعاءات للباك-إند Express.

- **"كيف بتوصل تحديثات المحادثات لحظياً (real-time) للوحة؟"**
  ميجريشن `20260302_enable_realtime.sql` تفعّل خاصية Realtime بـSupabase (Postgres logical replication)، والفرونت إند (`ConversationsPage.tsx`) يشترك بالتغييرات مباشرة بدل الـpolling.

- **"وين منطق عرض مقاييس الموديل (دقة/F1)؟"**
  [ModelMetricsPage.tsx](src/components/dashboard/ModelMetricsPage.tsx) — يقرأ من `GET /api/model-metrics` اللي مصدرها `system_settings` (key=`model_eval_results`)، مبني على `run_evaluation.cjs` و`eval_gold_set.csv` بجذر المشروع.

- **"وين تتحكمي بصلاحيات الأعضاء وطلبات التسجيل بالواجهة؟"**
  [TeamManagement.tsx](src/components/dashboard/TeamManagement.tsx) — تقرأ/تعدّل `profiles`/`user_roles` مباشرة عبر Supabase client (RLS يحمي الوصول) بدل المرور بالباك-إند، حتى تشتغل الميزة حتى لو Render نايم (الخطة المجانية).

---

## 10. المعمارية والنشر (سياق مهم لأي سؤال "ليش هيك بنيتوا النظام")

- **"وين نشرتوا كل جزء؟"**
  الواجهة (React/Vite) → Vercel. الباك-إند (Express) → Render (`senitbankps.onrender.com`). قاعدة البيانات → Supabase. خدمة التصنيف/الembeddings (Python/FastAPI) → Hugging Face Docker Space (ملفات النشر بـ[hf-space/](hf-space/) ودليل `hf-space/DEPLOY.md`).

- **"ليش الخدمة السحابية Python/FastAPI منفصلة تماماً عن الباك-إند الرئيسي؟"**
  فصل مسؤوليات: أعباء الـML (تحميل موديل AraBERT + sentence-transformers بالذاكرة) منفصلة عن الباك-إند خفيف الوزن اللي بيدير الـwebhooks والـrouting، وبيئتا التشغيل مختلفتان (Python للأولى، Node للثانية).

---

**نصيحة أخيرة:** أي سؤال عن رقم أو عتبة (0.50، 5/15 دقيقة SLA، 6 ثواني batching، -1.0 avg_logprob...) لازم تربطيه بجملة "ضُبط على بيانات/تجربة فعلية" مو رقم اعتباطي — هيك بيصير قابل للدفاع فوراً قدام اللجنة.
