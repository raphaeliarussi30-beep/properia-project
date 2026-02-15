import type { CardAiListingContext, CardAiParsedInput, CardAiRule } from "@/lib/search/cardAiSummary";

export type CardRuleDebugRow = {
  type: "MUST" | "SHOULD" | "AVOID";
  featureKey: string;
  operator: string;
  expected: string;
  actual: string;
  passed: boolean;
};

const normalizeRuleOperator = (value?: string | null) => (value ?? "").toLowerCase().trim();

const getRuleActualValue = (
  rule: CardAiRule,
  listing: CardAiListingContext
): number | boolean | null => {
  const featureKey = String(rule.featureKey ?? "").toUpperCase();
  if (!featureKey) return null;

  if (featureKey.includes("_MIN_M")) {
    const value = listing.distances?.[featureKey];
    return typeof value === "number" ? value : null;
  }
  if (featureKey.includes("_COUNT_")) {
    const value = listing.counts?.[featureKey];
    return typeof value === "number" ? value : null;
  }
  if (featureKey.startsWith("LISTING_HAS_") || featureKey === "LISTING_IS_MOBILADO") {
    return Boolean(listing.flags?.[featureKey]);
  }
  return null;
};

export const evaluateRuleDebug = (rule: CardAiRule, listing: CardAiListingContext): boolean => {
  const operator = normalizeRuleOperator(rule.operator);
  const expectedValue = rule.value;
  const actualValue = getRuleActualValue(rule, listing);

  if (operator === "eq") {
    return Boolean(actualValue) === Boolean(expectedValue);
  }
  if (typeof expectedValue !== "number") return false;
  if (typeof actualValue !== "number") {
    const featureKey = String(rule.featureKey ?? "").toUpperCase();
    if (featureKey.includes("_MIN_M")) {
      if (operator === "gte") return true;
      if (operator === "lte") return false;
    }
    return false;
  }
  if (operator === "lte") return actualValue <= expectedValue;
  if (operator === "gte") return actualValue >= expectedValue;
  return false;
};

const formatRuleValue = (value: number | boolean | null | undefined) => {
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toFixed(2);
  return "n/a";
};

export const buildCardRuleDebugRows = (
  parsed: CardAiParsedInput,
  listing: CardAiListingContext
): CardRuleDebugRow[] => {
  const toRows = (rules: CardAiRule[] | undefined, type: CardRuleDebugRow["type"]) =>
    (rules ?? [])
      .filter((rule) => String(rule.featureKey ?? "").trim().length > 0)
      .map((rule) => {
        const actualValue = getRuleActualValue(rule, listing);
        return {
          type,
          featureKey: String(rule.featureKey ?? "").toUpperCase(),
          operator: normalizeRuleOperator(rule.operator) || "n/a",
          expected: formatRuleValue(
            typeof rule.value === "number" || typeof rule.value === "boolean"
              ? rule.value
              : null
          ),
          actual: formatRuleValue(actualValue),
          passed: evaluateRuleDebug(rule, listing),
        };
      });

  return [...toRows(parsed.must, "MUST"), ...toRows(parsed.should, "SHOULD"), ...toRows(parsed.avoid, "AVOID")];
};
