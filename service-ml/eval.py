import json
import os
from typing import Dict, List

from model_utils import INTENT_LABELS, load_model, predict_proba


EVAL_PATH = os.path.join(os.path.dirname(__file__), "data", "eval_set.jsonl")


def load_eval() -> List[Dict]:
    items: List[Dict] = []
    if not os.path.exists(EVAL_PATH):
        return items
    with open(EVAL_PATH, "r", encoding="utf-8") as handle:
        for line in handle:
            line = line.strip()
            if not line:
                continue
            items.append(json.loads(line))
    return items


def score_example(probs: Dict[str, float], labels: List[str]) -> Dict[str, float]:
    hits = 0
    misses = 0
    for label in INTENT_LABELS:
        score = probs.get(label, 0.0)
        if label in labels:
            hits += 1 if score >= 0.45 else 0
        else:
            misses += 1 if score >= 0.6 else 0
    total = max(1, len(labels))
    return {
        "hit_rate": hits / total,
        "false_positive": misses / max(1, len(INTENT_LABELS) - len(labels)),
    }


def main() -> None:
    items = load_eval()
    if not items:
        print("No eval_set.jsonl found.")
        return
    vectorizer, models = load_model()
    totals = {"hit_rate": 0.0, "false_positive": 0.0}
    for item in items:
        probs = predict_proba(vectorizer, models, item["queryText"])
        result = score_example(probs, item.get("labels", []))
        totals["hit_rate"] += result["hit_rate"]
        totals["false_positive"] += result["false_positive"]
        print(item["queryText"], result)
    count = len(items)
    print(
        "avg_hit_rate",
        round(totals["hit_rate"] / count, 3),
        "avg_false_positive",
        round(totals["false_positive"] / count, 3),
    )


if __name__ == "__main__":
    main()
