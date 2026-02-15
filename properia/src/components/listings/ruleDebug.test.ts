import { test } from "node:test";
import assert from "node:assert/strict";

import { buildCardRuleDebugRows, evaluateRuleDebug } from "./ruleDebug";

test("A) gte + feature null => satisfaz", () => {
  const rule = { featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150 };
  const listing = { distances: {} };
  assert.equal(evaluateRuleDebug(rule, listing), true);
});

test("B) gte + valor menor que threshold => violado", () => {
  const rule = { featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150 };
  const listing = { distances: { FOOD_BAR_MIN_M: 80 } };
  assert.equal(evaluateRuleDebug(rule, listing), false);
});

test("C) gte + valor maior que threshold => satisfaz", () => {
  const rule = { featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150 };
  const listing = { distances: { FOOD_BAR_MIN_M: 300 } };
  assert.equal(evaluateRuleDebug(rule, listing), true);
});

test("D) lte + feature null => violado", () => {
  const rule = { featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150 };
  const listing = { distances: {} };
  assert.equal(evaluateRuleDebug(rule, listing), false);
});

test("E) lte + valor menor ou igual threshold => satisfaz", () => {
  const rule = { featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150 };
  const listing = { distances: { FOOD_BAR_MIN_M: 80 } };
  assert.equal(evaluateRuleDebug(rule, listing), true);
});

test("F) Regras técnicas exibem operator/value reais da regra (gte 150), sem fallback lte 1500", () => {
  const parsed = {
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150 }],
    avoid: [],
  };
  const listing = { distances: {} };
  const rows = buildCardRuleDebugRows(parsed, listing);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "SHOULD");
  assert.equal(rows[0].featureKey, "FOOD_BAR_MIN_M");
  assert.equal(rows[0].operator, "gte");
  assert.equal(rows[0].expected, "150");
  assert.equal(rows[0].actual, "n/a");
  assert.equal(rows[0].passed, true);
});
