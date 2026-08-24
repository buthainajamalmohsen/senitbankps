"""
Generates the two evidence figures for the SRS from REAL data already produced
by run_evaluation.cjs on 2026-07-06 (eval_results.json, 140-message golden set).
No numbers are invented here — every value comes from that file.

Run: python make_real_figures.py   (matplotlib/numpy/sklearn required)
Outputs (next to this script):
  fig_confidence_calibration.png
  fig_confusion_matrix.png
  real_numbers_summary.md
"""
import json
import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import confusion_matrix, classification_report

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
with open(os.path.join(ROOT, "eval_results.json"), encoding="utf-8") as f:
    data = json.load(f)

summary = data["summary"]
rows = data["results"]

CATEGORY_EN = {
    "مشاكل التطبيق": "App Issues",
    "تأخر التحويلات": "Transfer Delays",
    "استفسارات الرصيد": "Balance Inquiries",
    "إعادة تعيين كلمة المرور": "Password Reset",
    "مشاكل البطاقة": "Card Issues",
    "رسوم غير متوقعة": "Unexpected Fees",
    "تحديث البيانات": "Data Update",
    "ATM": "ATM",
    "خدمات إلكترونية": "E-Services",
    "شكاوى": "Complaints",
    "احتيال": "Fraud",
    "شركات": "Corporate",
    "استفسارات عامة": "General Inquiries",
    "عبث": "Spam/Trolling",
}
LABELS_AR = list(CATEGORY_EN.keys())
LABELS_EN = [CATEGORY_EN[c] for c in LABELS_AR]

y_true = [r["category"] for r in rows]
y_pred = [r["bert_category"] for r in rows]

# --- sanity re-derivation (trust but verify the summary numbers) ---
n = len(rows)
classifier_correct = sum(1 for r in rows if r["bert_category"] == r["category"])
system_correct = sum(1 for r in rows if r["system_category"] == r["category"])
sentiment_correct = sum(1 for r in rows if r["system_sentiment"] == r["sentiment"])
gated = [r for r in rows if r["bert_confidence"] is not None and r["bert_confidence"] >= 0.50]
gated_correct = sum(1 for r in gated if r["bert_category"] == r["category"])

recomputed = {
    "n": n,
    "classifier_accuracy_recomputed": round(100 * classifier_correct / n, 1),
    "system_category_accuracy_recomputed": round(100 * system_correct / n, 1),
    "sentiment_accuracy_recomputed": round(100 * sentiment_correct / n, 1),
    "bert_coverage_recomputed": round(100 * len(gated) / n, 1),
    "bert_precision_when_confident_recomputed": round(100 * gated_correct / len(gated), 1) if gated else None,
}

# =====================================================================
# Figure 1 — Confidence calibration (real distribution, not illustrative)
# =====================================================================
bins = [0.0, 0.3, 0.5, 0.7, 0.9, 1.0001]
bin_labels = ["<0.30", "0.30–0.49", "0.50–0.69", "0.70–0.89", "0.90–1.00"]
bucket_n = [0] * (len(bins) - 1)
bucket_correct = [0] * (len(bins) - 1)
for r in rows:
    c = r["bert_confidence"]
    if c is None:
        continue
    for i in range(len(bins) - 1):
        if bins[i] <= c < bins[i + 1]:
            bucket_n[i] += 1
            if r["bert_category"] == r["category"]:
                bucket_correct[i] += 1
            break
bucket_acc = [100 * c / n_ if n_ else 0 for c, n_ in zip(bucket_correct, bucket_n)]

fig, ax1 = plt.subplots(figsize=(8, 5))
x = np.arange(len(bin_labels))
bars = ax1.bar(x, bucket_n, color="#94a3b8", label="Messages in bucket (n)")
ax1.set_xlabel("AraBERT confidence bucket")
ax1.set_ylabel("Number of messages", color="#475569")
ax1.set_xticks(x)
ax1.set_xticklabels(bin_labels)
for i, b in enumerate(bars):
    ax1.text(b.get_x() + b.get_width() / 2, b.get_height() + 0.5, str(bucket_n[i]),
              ha="center", va="bottom", fontsize=9, color="#334155")

ax2 = ax1.twinx()
ax2.plot(x, bucket_acc, color="#dc2626", marker="o", linewidth=2, label="Accuracy (%)")
for i, a in enumerate(bucket_acc):
    ax2.text(x[i], a + 2, f"{a:.0f}%", ha="center", color="#dc2626", fontsize=9, fontweight="bold")
ax2.axhline(y=bucket_acc[2] if len(bucket_acc) > 2 else 0, color="#dc2626", linestyle=":", linewidth=0.8, alpha=0)
ax2.set_ylabel("Accuracy of AraBERT prediction (%)", color="#dc2626")
ax2.set_ylim(0, 110)

# mark the 0.50 gate boundary between bucket 1 (<0.30/0.30-0.49) and bucket 2 (0.50-0.69)
ax1.axvline(x=1.5, color="#0f172a", linestyle="--", linewidth=1.2)
ax1.text(1.55, max(bucket_n) * 0.92, "0.50 acceptance\ngate (FR1.4)", fontsize=8, color="#0f172a")

lines1, labels1 = ax1.get_legend_handles_labels()
lines2, labels2 = ax2.get_legend_handles_labels()
ax1.legend(lines1 + lines2, labels1 + labels2, loc="upper left", fontsize=8)
plt.title("AraBERT confidence calibration — 140-message golden validation set\n"
          "(real predictions from eval_results.json, generated 2026-07-06)")
fig.tight_layout()
fig.savefig(os.path.join(HERE, "fig_confidence_calibration.png"), dpi=300)
plt.close(fig)

# =====================================================================
# Figure 2 — Confusion matrix (AraBERT category classifier, 14 classes)
# =====================================================================
cm = confusion_matrix(y_true, y_pred, labels=LABELS_AR)
fig2, ax = plt.subplots(figsize=(11, 9))
im = ax.imshow(cm, cmap="Blues")
ax.set_xticks(np.arange(len(LABELS_EN)))
ax.set_yticks(np.arange(len(LABELS_EN)))
ax.set_xticklabels(LABELS_EN, rotation=45, ha="right", fontsize=8)
ax.set_yticklabels(LABELS_EN, fontsize=8)
ax.set_xlabel("Predicted category (AraBERT)")
ax.set_ylabel("True category (gold label)")
ax.set_title("AraBERT category classifier — confusion matrix\n"
             "140-message golden validation set (real results, 2026-07-06)")
thresh = cm.max() / 2.0
for i in range(cm.shape[0]):
    for j in range(cm.shape[1]):
        v = cm[i, j]
        if v > 0:
            ax.text(j, i, str(v), ha="center", va="center", fontsize=8,
                     color="white" if v > thresh else "black")
fig2.colorbar(im, ax=ax, fraction=0.046, pad=0.04, label="Message count")
fig2.tight_layout()
fig2.savefig(os.path.join(HERE, "fig_confusion_matrix.png"), dpi=300)
plt.close(fig2)

# =====================================================================
# Text report
# =====================================================================
report = classification_report(y_true, y_pred, labels=LABELS_AR, target_names=LABELS_EN,
                                zero_division=0, digits=3)

with open(os.path.join(HERE, "real_numbers_summary.md"), "w", encoding="utf-8") as f:
    f.write("# Real evaluation numbers (source: eval_results.json, generated 2026-07-06)\n\n")
    f.write(f"Golden validation set size: **{n}** manually labeled messages.\n\n")
    f.write("## Headline numbers (as stored in eval_results.json summary, and independently re-verified from the 140 raw rows)\n\n")
    f.write("| Metric | Stored in eval_results.json | Recomputed from raw rows |\n|---|---|---|\n")
    f.write(f"| AraBERT classifier accuracy (category alone) | {summary['classifier_accuracy']}% | {recomputed['classifier_accuracy_recomputed']}% |\n")
    f.write(f"| Full system category accuracy (gate + LLM fallback) | {summary['system_category_accuracy']}% | {recomputed['system_category_accuracy_recomputed']}% |\n")
    f.write(f"| Sentiment accuracy | {summary['sentiment_accuracy']}% | {recomputed['sentiment_accuracy_recomputed']}% |\n")
    f.write(f"| Coverage at 0.50 gate (share of messages AraBERT handles alone) | {summary['bert_coverage']}% | {recomputed['bert_coverage_recomputed']}% |\n")
    f.write(f"| AraBERT precision when confidence ≥ 0.50 | {summary['bert_precision_when_confident']}% | {recomputed['bert_precision_when_confident_recomputed']}% |\n\n")
    f.write("## Confidence-bucket breakdown (feeds Figure 10)\n\n")
    f.write("| Confidence bucket | n messages | AraBERT accuracy |\n|---|---|---|\n")
    for lbl, cnt, acc in zip(bin_labels, bucket_n, bucket_acc):
        f.write(f"| {lbl} | {cnt} | {acc:.1f}% |\n")
    f.write("\n## Per-category precision / recall / F1 (AraBERT vs gold label)\n\n```\n")
    f.write(report)
    f.write("\n```\n")

print("Done.")
print(json.dumps(recomputed, indent=2, ensure_ascii=False))
print("Bucket breakdown:", list(zip(bin_labels, bucket_n, [round(a, 1) for a in bucket_acc])))
