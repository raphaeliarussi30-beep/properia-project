import { test } from "node:test";
import assert from "node:assert/strict";

import { extractPromptIntentions } from "./promptIntent";

test("extractPromptIntentions - silencio + metro", () => {
  const intent = extractPromptIntentions("apartamento silencioso perto do metro");
  const keys = intent.intentions.map((item) => item.key);
  assert.ok(keys.includes("silencio"));
  assert.ok(keys.includes("perto_do_metro"));
});

test("extractPromptIntentions - zona calma parques escolas", () => {
  const intent = extractPromptIntentions("zona calma com parques e escolas");
  const keys = intent.intentions.map((item) => item.key);
  assert.ok(keys.includes("zona_calma"));
  assert.ok(keys.includes("parques_verde"));
  assert.ok(keys.includes("escolas_familia"));
});

test("extractPromptIntentions - stopwords nao entram em unmapped", () => {
  const intent = extractPromptIntentions(
    "apartamento no porto com playstation e tambem com televisao t3"
  );
  assert.ok(intent.unmappedTerms.includes("playstation"));
  assert.ok(!intent.unmappedTerms.includes("tambem"));
  assert.ok(!intent.unmappedTerms.includes("tambem com"));
  assert.ok(!intent.unmappedTerms.includes("com televisao"));
  assert.ok(!intent.unmappedTerms.includes("televisao"));
  assert.ok(!intent.unmappedTerms.includes("televisao t3"));
});

test("extractPromptIntentions - sem bares nao gera vida_noturna", () => {
  const intent = extractPromptIntentions("zona tranquila e residencial, sem bares");
  const keys = intent.intentions.map((item) => item.key);
  assert.ok(!keys.includes("vida_noturna"));
});
