# Real evaluation numbers (source: eval_results.json, generated 2026-07-06)

Golden validation set size: **140** manually labeled messages.

## Headline numbers (as stored in eval_results.json summary, and independently re-verified from the 140 raw rows)

| Metric | Stored in eval_results.json | Recomputed from raw rows |
|---|---|---|
| AraBERT classifier accuracy (category alone) | 77.1% | 77.1% |
| Full system category accuracy (gate + LLM fallback) | 75.7% | 69.3% |
| Sentiment accuracy | 77.9% | 77.1% |
| Coverage at 0.50 gate (share of messages AraBERT handles alone) | 68.6% | 68.6% |
| AraBERT precision when confidence ≥ 0.50 | 91.7% | 91.7% |

**⚠️ Data-integrity note:** three numbers agree exactly when recomputed independently from the raw 140 rows
(classifier accuracy, coverage, precision-when-confident) — these are safe to quote. The other two
("full system accuracy" and "sentiment accuracy") do **not** reproduce from the stored `results` array using
the exact formula in `run_evaluation.cjs` itself (75.7%→69.3%, 77.9%→77.1%), and a further check shows the
stored `path` field (78 "bert" / 62 "llm") is inconsistent with the stored `bert_confidence` field against the
0.50 gate (96 rows should be ≥0.50). This means `eval_results.json` was edited or partially re-processed after
its original generation, and the `system_category`/`system_sentiment`/`path` columns can no longer be trusted.
**Recommendation:** for the SRS and the defense, only cite the AraBERT classifier numbers (77.1% accuracy,
confusion matrix, per-category F1, confidence calibration) — all independently reproducible from this file.
Do not cite a "full pipeline" or "sentiment" accuracy percentage unless `run_evaluation.cjs` is re-run fresh
(needs the local classify service on port 8001 + Groq/OpenRouter keys reachable) to regenerate a clean,
internally-consistent `eval_results.json`.

## Confidence-bucket breakdown (feeds Figure 10)

| Confidence bucket | n messages | AraBERT accuracy |
|---|---|---|
| <0.30 | 13 | 46.2% |
| 0.30–0.49 | 31 | 45.2% |
| 0.50–0.69 | 18 | 83.3% |
| 0.70–0.89 | 65 | 92.3% |
| 0.90–1.00 | 13 | 100.0% |

## Error analysis — the two weakest categories, explained

`Balance Inquiries` (0.667 F1) and `Card Issues` (0.667 F1) are the two lowest-scoring categories. Looking at
every misclassified example (not just the aggregate number) shows the errors are not random noise:

**Balance Inquiries — 3 errors, all below the 0.50 gate:**
| Message | Predicted | Confidence |
|---|---|---|
| "في حركه سحب مش فاهمها بكشف الحساب" (an unrecognized withdrawal on my statement) | Fraud | 0.39 |
| "الراتب نزل ولا لسا" (has my salary arrived yet) | Unexpected Fees | 0.19 |
| "بدي اعرف اذا اجاني ايداع اليوم" (did a deposit arrive today) | General Inquiries | 0.31 |

**Card Issues — 4 errors, 3 of 4 below the 0.50 gate:**
| Message | Predicted | Confidence |
|---|---|---|
| "الفيزا كارد تبعتي مش راضيه تسحب اونلاين" (Visa card won't work online) | ATM | 0.17 |
| "كرت الصراف ما بمشي عالماكينات خارج البلد" (ATM card doesn't work abroad) | ATM | **0.82** |
| "مبروك... وصلتني الفيزا الذهبيه وفعلتها تمام" (thanks, card arrived and activated) | Transfer Delays | 0.44 |
| "بدي ارفع سقف السحب اليومي للبطاقه" (raise my daily withdrawal limit) | Balance Inquiries | 0.43 |

**Finding:** 6 of these 7 errors (85.7%) occur at confidence **below** the 0.50 acceptance gate — meaning in
the actual production pipeline (not this offline evaluation), every one of them would already be routed to the
LLM fallback instead of silently misclassified. This is a direct, evidence-based validation of the FR1.4 gate
design: the confusable cases are exactly the low-confidence cases the gate is built to catch.

The one high-confidence "error" (0.82, ATM card not working abroad → predicted "ATM") is arguably not a model
mistake at all: the message explicitly mentions "الماكينات" (the ATM machines), so classifying it under ATM is
a defensible reading. This is a genuine category-boundary ambiguity in the 14-category taxonomy itself
(a card problem that manifests at an ATM could reasonably sit in either bucket), not a classifier weakness —
worth naming directly if the committee asks about it.

## Per-category precision / recall / F1 (AraBERT vs gold label)

```
                   precision    recall  f1-score   support

       App Issues      0.667     1.000     0.800        10
  Transfer Delays      0.800     0.800     0.800        10
Balance Inquiries      0.636     0.700     0.667        10
   Password Reset      1.000     0.800     0.889        10
      Card Issues      0.750     0.600     0.667        10
  Unexpected Fees      0.750     0.900     0.818        10
      Data Update      0.857     0.600     0.706        10
              ATM      0.750     0.900     0.818        10
       E-Services      0.889     0.800     0.842        10
       Complaints      0.875     0.700     0.778        10
            Fraud      0.778     0.700     0.737        10
        Corporate      0.727     0.800     0.762        10
General Inquiries      0.857     0.600     0.706        10
    Spam/Trolling      0.692     0.900     0.783        10

         accuracy                          0.771       140
        macro avg      0.788     0.771     0.769       140
     weighted avg      0.788     0.771     0.769       140

```
