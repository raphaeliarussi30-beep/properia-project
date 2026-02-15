import { test } from "node:test";
import assert from "node:assert/strict";

import { buildPoiEmbeddingText } from "./enrichment";

const hasDigits = (text: string) => /\d/.test(text);

const bannedPhrases = [
  "baseado em pontos de interesse agregados",
  "variam conforme o entorno",
  "depende do local",
  "na envolvente",
  "contexto de localização",
];

const countIntentions = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("intenção:")).length;

test("buildPoiEmbeddingText - rich poi summary", () => {
  const { aiEmbeddingText, aiEmbeddingMissing } = buildPoiEmbeddingText({
    mt: 300,
    tr: 1200,
    bs: 200,
    tb: null,
    hw: 500,
    cy1: 3,
    sp: 250,
    ph: 300,
    cm: 200,
    sh: 1400,
    po: 600,
    bn: 400,
    cl: 300,
    sc: 700,
    cr: 600,
    un: 1500,
    lb: 900,
    rs1: 7,
    cf1: 3,
    br1: 2,
    nt1: 2,
    cn: 1200,
    th: 1600,
    ms: 900,
    pk: 800,
    pk1: 3,
    gy: 650,
    be: null,
    rv: null,
    hs: 900,
    vt: 700,
  });

  assert.ok(aiEmbeddingText.length > 0);
  assert.ok(!hasDigits(aiEmbeddingText));
  assert.ok(!aiEmbeddingText.includes("_ausente"));
  assert.ok(!aiEmbeddingText.includes("_fraco"));
  assert.ok(!bannedPhrases.some((phrase) => aiEmbeddingText.toLowerCase().includes(phrase)));
  assert.ok(countIntentions(aiEmbeddingText) >= 6);

  const lines = aiEmbeddingText.split("\n").map((line) => line.trim()).filter(Boolean);
  const sentenceBlock = lines[0] ?? "";
  const sentenceCount = sentenceBlock.split(".").map((s) => s.trim()).filter(Boolean).length;
  assert.ok(sentenceCount >= 2 && sentenceCount <= 4);

  assert.deepEqual(aiEmbeddingMissing.missingFields.sort(), ["be", "rv", "tb"].sort());
});

test("buildPoiEmbeddingText - minimal poi summary still produces 2 sentences", () => {
  const { aiEmbeddingText } = buildPoiEmbeddingText({
    mt: 300,
  });

  assert.ok(aiEmbeddingText.length > 0);
  const lines = aiEmbeddingText.split("\n").map((line) => line.trim()).filter(Boolean);
  const sentenceBlock = lines[0] ?? "";
  const sentenceCount = sentenceBlock.split(".").map((s) => s.trim()).filter(Boolean).length;
  assert.ok(sentenceCount >= 2 && sentenceCount <= 4);
});

test("buildPoiEmbeddingText - onlyShopping", () => {
  const { aiEmbeddingText } = buildPoiEmbeddingText({
    sh: 300,
  });

  assert.ok(aiEmbeddingText.includes("intenção:compras_shopping_forte"));
});

test("buildPoiEmbeddingText - onlyCulture", () => {
  const { aiEmbeddingText } = buildPoiEmbeddingText({
    cn: 400,
  });

  assert.ok(aiEmbeddingText.includes("intenção:cultura_lazer_medio"));
});

test("buildPoiEmbeddingText - onlyStudentStrong", () => {
  const { aiEmbeddingText } = buildPoiEmbeddingText({
    un: 300,
    mt: 400,
  });

  assert.ok(aiEmbeddingText.includes("intenção:universidade_estudante_forte"));
});

test("buildPoiEmbeddingText - calmArea", () => {
  const { aiEmbeddingText, aiEmbeddingMissing } = buildPoiEmbeddingText({
    pk: 300,
    sc: 600,
    rs1: null,
  });

  assert.ok(aiEmbeddingText.includes("vibe:residencial_calma"));
  assert.ok(aiEmbeddingMissing.tradeoffs?.includes("contraponto:menos_vida_noturna"));
});

test("buildPoiEmbeddingText - nightlife intense and noise", () => {
  const { aiEmbeddingText, aiEmbeddingMissing } = buildPoiEmbeddingText({
    br1: 4,
    nt1: 1,
  });

  assert.ok(aiEmbeddingMissing.tradeoffs?.includes("contraponto:vida_noturna_intensa"));
  assert.ok(aiEmbeddingMissing.tradeoffs?.includes("contraponto:ruido_noturno"));
  assert.ok(!aiEmbeddingText.includes("contraponto:"));
});

test("buildPoiEmbeddingText - residential no tradeoffs", () => {
  const { aiEmbeddingText, aiEmbeddingMissing } = buildPoiEmbeddingText({
    br1: 0,
    nt1: 0,
    rs1: 1,
    cf1: 1,
  });

  assert.ok(!aiEmbeddingText.includes("contraponto:"));
  assert.ok(!aiEmbeddingMissing.tradeoffs?.includes("contraponto:vida_noturna_intensa"));
  assert.ok(!aiEmbeddingMissing.tradeoffs?.includes("contraponto:ruido_noturno"));
  assert.ok(!aiEmbeddingMissing.tradeoffs?.includes("contraponto:turismo_forte"));
});

test("buildPoiEmbeddingText - tourism strong", () => {
  const { aiEmbeddingText, aiEmbeddingMissing } = buildPoiEmbeddingText({
    hostels: 2,
    hotels: 1,
    attractions: 1,
    museums: 1,
    monuments: 0,
  });

  assert.ok(aiEmbeddingMissing.tradeoffs?.includes("contraponto:turismo_forte"));
  assert.ok(!aiEmbeddingText.includes("contraponto:"));
});

test("buildPoiEmbeddingText - tradeoffs do not affect aiEmbeddingText", () => {
  const base = buildPoiEmbeddingText({
    rs1: 2,
    cf1: 2,
  });
  const withTradeoffs = buildPoiEmbeddingText({
    rs1: 2,
    cf1: 2,
    br1: 4,
    nt1: 1,
  });

  assert.ok(!base.aiEmbeddingText.includes("contraponto:"));
  assert.ok(!withTradeoffs.aiEmbeddingText.includes("contraponto:"));
});
