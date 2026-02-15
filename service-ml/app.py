from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel

from .model_utils import INTENT_LABELS, load_model, predict_proba

app = FastAPI()


class PredictRequest(BaseModel):
    queryText: str


class PredictResponse(BaseModel):
    probabilities: dict[str, float]


@app.post("/predict-intents", response_model=PredictResponse)
def predict_intents(payload: PredictRequest):
    vectorizer, classifier = load_model()
    probabilities = predict_proba(vectorizer, classifier, [payload.queryText])
    for label in INTENT_LABELS:
        probabilities.setdefault(label, 0.0)
    return PredictResponse(probabilities=probabilities)
