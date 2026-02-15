from __future__ import annotations

import json
import os
from typing import List

import numpy as np
import psycopg2
from psycopg2.extras import RealDictCursor
from .model_utils import INTENT_LABELS, build_model, load_model, save_model

MODEL_PATH = "service-ml/data/model.joblib"

DATABASE_URL = "postgresql://properia:properia@localhost:5432/properia?schema=public"


def normalize_db_url(url: str) -> str:
    if "schema=" not in url:
        return url
    return url.split("?", 1)[0]


def fetch_training_rows(limit: int = 500):
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not set")
    conn = psycopg2.connect(normalize_db_url(DATABASE_URL))
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                SELECT id, query_text, labels_json
                FROM training_examples
                WHERE used_in_training = false
                ORDER BY created_at ASC
                LIMIT %s
                """,
                (limit,),
            )
            rows = cur.fetchall()
        return rows, conn
    except Exception:
        conn.close()
        raise


def mark_rows_used(conn, ids: List[str]):
    if not ids:
        return
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE training_examples SET used_in_training = true WHERE id = ANY(%s)",
            (ids,),
        )
    conn.commit()


def main():
    rows, conn = fetch_training_rows()
    try:
        if not rows:
            return
        texts = [row["query_text"] for row in rows]
        labels = []
        for row in rows:
            raw = row.get("labels_json")
            intents = []
            if isinstance(raw, dict):
                intents = raw.get("intents", [])
            elif isinstance(raw, str):
                try:
                    intents = json.loads(raw).get("intents", [])
                except Exception:
                    intents = []
            labels.append([label for label in intents if label in INTENT_LABELS])

        vectorizer, classifiers = load_model()
        X = vectorizer.transform(texts)
        label_matrix = []
        for row in labels:
            label_matrix.append([1 if label in row else 0 for label in INTENT_LABELS])
        Y = np.array(label_matrix)

        for idx, label in enumerate(INTENT_LABELS):
            clf = classifiers.get(label)
            if clf is None:
                continue
            y = Y[:, idx]
            try:
                clf.partial_fit(X, y, classes=np.array([0, 1]))
            except ValueError:
                vectorizer, classifiers = build_model()
                X = vectorizer.transform(texts)
                clf = classifiers[label]
                clf.partial_fit(X, y, classes=np.array([0, 1]))
        save_model(vectorizer, classifiers)

        mark_rows_used(conn, [row["id"] for row in rows])
    finally:
        conn.close()


if __name__ == "__main__":
    main()
