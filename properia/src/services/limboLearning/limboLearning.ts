import { prisma } from "@/lib/prisma";
import type { SearchIntent } from "@/services/search/types";
import { isBlockedQuery } from "@/services/search/promptPipeline";

const ENABLE_LIMBO_LEARNING = process.env.ENABLE_LIMBO_LEARNING === "true";
const LIMBO_ML_URL = process.env.LIMBO_ML_URL;
const LIMBO_INTENT_OPTIONS = [
  "bom_para_familia",
  "perto_de_transportes",
  "zona_tranquila",
  "boa_valorizacao",
  "centro_movimentado",
  "custo_beneficio",
] as const;

const DEFAULT_NEEDS_FEEDBACK_CONFIDENCE = 0.6;
const SUGGESTED_MIN_CONFIDENCE = 0.45;
const SUGGESTED_MAX_CONFIDENCE = 0.8;
const AUTO_RESOLVED_CONFIDENCE = 0.6;

const getConfidenceValues = (intent: SearchIntent) => {
  const values: number[] = [];
  Object.values(intent.hardFilters).forEach((value) => {
    if (!value || typeof value !== "object") return;
    if ("confidence" in value && typeof value.confidence === "number") {
      values.push(value.confidence);
    }
  });
  return values;
};

export const computeMaxConfidence = (intent: SearchIntent) => {
  const values = getConfidenceValues(intent);
  if (!values.length) return 0;
  return Math.max(...values);
};

export const computeNeedsFeedback = (intent: SearchIntent) => {
  const hardCount = Object.entries(intent.hardFilters).filter(([key, value]) => {
    if (key === "status") return false;
    return Boolean(value);
  }).length;
  const hasSoft = intent.softPreferences.length > 0;
  const hasSemantic = Boolean(intent.semanticQuery?.trim());
  const hasSignal = hardCount > 0 || hasSoft || hasSemantic;
  const maxConfidence = computeMaxConfidence(intent);
  const lowConfidence = maxConfidence > 0 && maxConfidence < DEFAULT_NEEDS_FEEDBACK_CONFIDENCE;
  const softIsGeneric =
    intent.softPreferences.length <= 1 &&
    intent.softPreferences.every((pref) => pref.key === "descricao");
  if (hardCount === 0 && !hasSoft && !hasSemantic) return true;
  if (hardCount === 0 && softIsGeneric && !hasSemantic) return true;
  return !hasSignal || lowConfidence;
};

export const isGenericPrompt = (intent: SearchIntent) => {
  const hardCount = Object.entries(intent.hardFilters).filter(([key, value]) => {
    if (key === "status") return false;
    return Boolean(value);
  }).length;
  const softIsGeneric =
    intent.softPreferences.length <= 1 &&
    intent.softPreferences.every((pref) => pref.key === "descricao");
  return hardCount === 0 && (intent.softPreferences.length === 0 || softIsGeneric);
};

export const getIntentOptions = () => [...LIMBO_INTENT_OPTIONS];

export const logLimboQuery = async (params: {
  queryText: string;
  intent: SearchIntent;
  maxConfidence: number;
}) => {
  if (!ENABLE_LIMBO_LEARNING) return;
  try {
    await prisma.limboQuery.create({
      data: {
        queryText: params.queryText,
        parsedJson: {
          hardFilters: params.intent.hardFilters,
          softPreferences: params.intent.softPreferences,
          semanticQuery: params.intent.semanticQuery,
          debug: params.intent.debug,
        },
        maxConfidence: params.maxConfidence,
        status: "pending",
      },
    });
  } catch {
    // ignore logging failures
  }
};

export const predictSuggestedIntents = async (queryText: string) => {
  if (!ENABLE_LIMBO_LEARNING || !LIMBO_ML_URL) {
    return { suggested: [] as string[], skipFeedback: false };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1200);
  try {
    const response = await fetch(`${LIMBO_ML_URL}/predict-intents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryText }),
      signal: controller.signal,
    });
    if (!response.ok) return [] as string[];
    const data = (await response.json()) as {
      probabilities?: Record<string, number>;
    };
    const entries = Object.entries(data.probabilities ?? {});
    const suggested = entries
      .filter(([, score]) => score >= SUGGESTED_MIN_CONFIDENCE && score <= SUGGESTED_MAX_CONFIDENCE)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([label]) => label);
    const skipFeedback = shouldSkipFeedback(data.probabilities ?? undefined);
    return { suggested, skipFeedback };
  } catch {
    return { suggested: [] as string[], skipFeedback: false };
  } finally {
    clearTimeout(timeout);
  }
};

export const limboLearningEnabled = () => ENABLE_LIMBO_LEARNING;

export const shouldSkipFeedback = (probabilities?: Record<string, number>) => {
  if (!probabilities) return false;
  return Object.values(probabilities).some((score) => score >= AUTO_RESOLVED_CONFIDENCE);
};

export { isBlockedQuery };
