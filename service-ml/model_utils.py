from __future__ import annotations

import os
from typing import Dict, List, Tuple

import joblib
import numpy as np
from sklearn.feature_extraction.text import HashingVectorizer
from sklearn.linear_model import SGDClassifier

INTENT_LABELS = [
    "familyFriendly",
    "nearSchools",
    "nearParks",
    "quietArea",
    "petFriendly",
    "nearMetro",
]

MODEL_PATH = "service-ml/data/model.joblib"


def build_model() -> Tuple[HashingVectorizer, Dict[str, SGDClassifier]]:
    vectorizer = HashingVectorizer(
        n_features=2**18, alternate_sign=False, norm="l2"
    )
    classifiers = {
        label: SGDClassifier(loss="log_loss", max_iter=1000, tol=1e-3)
        for label in INTENT_LABELS
    }
    return vectorizer, classifiers


def load_model():
    if os.path.exists(MODEL_PATH):
        try:
            data = joblib.load(MODEL_PATH)
            if (
                isinstance(data, tuple)
                and len(data) == 2
                and isinstance(data[1], dict)
            ):
                return data
        except Exception:
            pass
    return build_model()


def save_model(vectorizer, classifiers):
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump((vectorizer, classifiers), MODEL_PATH)


def predict_proba(vectorizer, classifiers: Dict[str, SGDClassifier], texts: List[str]) -> Dict[str, float]:
    if not texts:
        return {label: 0.0 for label in INTENT_LABELS}
    try:
        X = vectorizer.transform(texts)
        results: Dict[str, float] = {}
        for label in INTENT_LABELS:
            clf = classifiers.get(label)
            if clf is None:
                results[label] = 0.0
                continue
            try:
                proba = clf.predict_proba(X)[0][1]
                results[label] = float(proba)
            except Exception:
                results[label] = 0.0
        return results
    except Exception:
        return {label: 0.0 for label in INTENT_LABELS}
