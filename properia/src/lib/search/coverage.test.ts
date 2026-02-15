import { test } from "node:test";
import assert from "node:assert/strict";

import { computeCoverage, parseListingEmbeddingTags } from "./coverage";
import { extractPromptIntentions } from "./promptIntent";

test("coverage - metro matched", () => {
  const promptIntent = extractPromptIntentions("apartamento perto do metro");
  const tags = parseListingEmbeddingTags("intenção:perto_do_metro_perto");
  const coverage = computeCoverage(promptIntent, tags);
  assert.ok(coverage.matched.some((m) => m.key === "perto_do_metro"));
});

test("coverage - metro not available when no tags", () => {
  const promptIntent = extractPromptIntentions("perto do metro");
  const tags = parseListingEmbeddingTags("");
  const coverage = computeCoverage(promptIntent, tags);
  const metroMissing = coverage.missing.find((m) => m.key === "perto_do_metro");
  assert.equal(metroMissing?.reason, "not_available");
});

test("coverage - metro not matched when tag exists but unfavorable", () => {
  const promptIntent = extractPromptIntentions("perto do metro");
  const tags = parseListingEmbeddingTags("intenção:perto_do_metro_longe");
  const coverage = computeCoverage(promptIntent, tags);
  const metroMissing = coverage.missing.find((m) => m.key === "perto_do_metro");
  assert.equal(metroMissing?.reason, "not_matched");
});

test("coverage - zona calma parques escolas strong", () => {
  const promptIntent = extractPromptIntentions("zona calma com parques e escolas");
  const tags = parseListingEmbeddingTags(
    [
      "vibe:residencial_calma",
      "intenção:parques_verde_medio",
      "intenção:escolas_familia_medio",
    ].join("\n")
  );
  const coverage = computeCoverage(promptIntent, tags);
  assert.equal(coverage.matchLevel, "strong");
});

test("coverage - zona animada com restaurantes", () => {
  const promptIntent = extractPromptIntentions("zona animada com restaurantes");
  const tags = parseListingEmbeddingTags(
    ["vibe:urbana_animada", "intenção:restaurantes_cafes_medio"].join("\n")
  );
  const coverage = computeCoverage(promptIntent, tags);
  assert.equal(coverage.matchLevel, "strong");
});
