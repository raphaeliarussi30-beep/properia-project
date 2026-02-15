import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildCardAiDetails,
  buildCardAiSummary,
  getCardProfileContext,
} from "./cardAiSummary";

test("snapshot family + quiet + commute + walkable", () => {
  const parsed = {
    lifestyleIntents: { FAMILY: 0.9, QUIET: 0.8, COMMUTE: 0.7, WALKABLE: 0.8, GREEN: 0.7 },
    must: [{ featureKey: "EDUCATION_SCHOOL_MIN_M", operator: "lte", value: 1200, weight: 2 }],
    should: [
      { featureKey: "TRANSPORT_METRO_MIN_M", operator: "lte", value: 900, weight: 2 },
      { featureKey: "SHOP_SUPERMARKET_MIN_M", operator: "lte", value: 800, weight: 2 },
      { featureKey: "LEISURE_PARK_COUNT_1000M", operator: "gte", value: 2, weight: 1 },
    ],
    avoid: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 250, weight: 2 }],
  };
  const context = {
    rankPercentile: 14,
    matchPercent: 86,
    distances: {
      EDUCATION_SCHOOL_MIN_M: 450,
      TRANSPORT_METRO_MIN_M: 220,
      SHOP_SUPERMARKET_MIN_M: 260,
      FOOD_BAR_MIN_M: 900,
    },
    counts: { LEISURE_PARK_COUNT_1000M: 3 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.headline, "Top 14% para o seu perfil");
  assert.ok(out.bullets.length <= 3);
  assert.ok(out.insight?.includes("família"));
});

test("snapshot beach + car + nightlife avoid", () => {
  const parsed = {
    lifestyleIntents: { BEACH: 0.95, CAR_FRIENDLY: 0.9, QUIET: 0.7 },
    must: [{ featureKey: "BEACH_MIN_M", operator: "lte", value: 1500, weight: 3 }],
    should: [
      { featureKey: "ROAD_MOTORWAY_LINK_MIN_M", operator: "lte", value: 1500, weight: 2 },
      { featureKey: "AMENITY_PARKING_MIN_M", operator: "lte", value: 600, weight: 2 },
    ],
    avoid: [
      { featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 400, weight: 2 },
      { featureKey: "FOOD_NIGHTCLUB_MIN_M", operator: "lte", value: 1000, weight: 3 },
    ],
  };
  const context = {
    matchPercent: 83,
    distances: {
      BEACH_MIN_M: 780,
      ROAD_MOTORWAY_LINK_MIN_M: 1100,
      AMENITY_PARKING_MIN_M: 240,
      FOOD_BAR_MIN_M: 1200,
      FOOD_NIGHTCLUB_MIN_M: 1800,
    },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.headline, "83% compatível com seu pedido");
  assert.ok(out.bullets.some((item) => item.toLowerCase().includes("praia")));
  assert.ok(out.insight?.toLowerCase().includes("carro"));
});

test("snapshot luxury + elevator + garage + sea view", () => {
  const parsed = {
    propertyIntents: { LUXURY: 0.9, SEA_VIEW: 0.9 },
    requiredPropertyFeatures: ["GARAGEM", "ELEVADOR"],
    preferredPropertyFeatures: ["VISTA_MAR", "PISCINA"],
    must: [
      { featureKey: "LISTING_HAS_GARAGEM", operator: "eq", value: true, weight: 3 },
      { featureKey: "LISTING_HAS_ELEVADOR", operator: "eq", value: true, weight: 3 },
    ],
    should: [{ featureKey: "LISTING_HAS_VISTA_MAR", operator: "eq", value: true, weight: 2 }],
    avoid: [],
  };
  const context = {
    rankPercentile: 9,
    matchPercent: 91,
    flags: {
      LISTING_HAS_GARAGEM: true,
      LISTING_HAS_ELEVADOR: true,
      LISTING_HAS_VISTA_MAR: true,
      LISTING_HAS_PISCINA: false,
    },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.headline, "Top 9% para o seu perfil");
  assert.ok(out.bullets.some((item) => item.toLowerCase().includes("garagem")));
  assert.ok(out.bullets.some((item) => item.toLowerCase().includes("elevador")));
});

test("A) QUIET + FOOD_BAR_MIN_M >= 150 satisfeita -> highlight de tranquilidade", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 80,
    distances: { FOOD_BAR_MIN_M: 500 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.ok(
    out.bullets.some((item) =>
      item.toLowerCase().includes("zona mais tranquila")
    )
  );
});

test("B) QUIET + FOOD_BAR_MIN_M >= 150 violada -> warning de movimento noturno", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 70,
    distances: { FOOD_BAR_MIN_M: 80 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.warning, "⚠ Pode haver algum movimento noturno por bares próximos.");
});

test("C) NIGHTLIFE + FOOD_BAR_MIN_M <= 150 satisfeita -> highlight de bares próximos", () => {
  const parsed = {
    lifestyleIntents: { NIGHTLIFE: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 84,
    distances: { FOOD_BAR_MIN_M: 90 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.ok(
    out.bullets.some((item) =>
      item.toLowerCase().includes("boa oferta de bares por perto")
    )
  );
});

test("D) NIGHTLIFE + FOOD_BAR_MIN_M <= 150 violada -> warning de pouca vida noturna", () => {
  const parsed = {
    lifestyleIntents: { NIGHTLIFE: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 62,
    distances: { FOOD_BAR_MIN_M: 480 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.warning, "⚠ Menos opções de vida noturna por perto.");
});

test("E) Sem lifestyle -> texto neutro para bares", () => {
  const parsed = {
    lifestyleIntents: {},
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 65,
    distances: { FOOD_BAR_MIN_M: 100 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.warning, "⚠ Distância maior de bares/discotecas.");
});

test("gte + feature null -> satisfaz regra", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 78,
    distances: {},
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.ok(
    out.bullets.some((item) =>
      item.toLowerCase().includes("zona mais tranquila")
    )
  );
  assert.equal(out.warning, undefined);
});

test("gte + valor menor que threshold -> violada", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 68,
    distances: { FOOD_BAR_MIN_M: 120 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.warning, "⚠ Pode haver algum movimento noturno por bares próximos.");
});

test("gte + valor maior que threshold -> satisfaz", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 74,
    distances: { FOOD_BAR_MIN_M: 300 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.ok(
    out.bullets.some((item) =>
      item.toLowerCase().includes("zona mais tranquila")
    )
  );
  assert.equal(out.warning, undefined);
});

test("lte + feature null -> violada", () => {
  const parsed = {
    lifestyleIntents: { NIGHTLIFE: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 60,
    distances: {},
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.equal(out.warning, "⚠ Menos opções de vida noturna por perto.");
});

test("lte + valor menor ou igual threshold -> satisfaz", () => {
  const parsed = {
    lifestyleIntents: { NIGHTLIFE: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    matchPercent: 82,
    distances: { FOOD_BAR_MIN_M: 140 },
  };

  const out = buildCardAiSummary(parsed, context, "pt-PT");
  assert.ok(
    out.bullets.some((item) =>
      item.toLowerCase().includes("boa oferta de bares por perto")
    )
  );
});

test("diferenciais: FOOD_BAR_MIN_M gte com n/a em QUIET -> sem bares por perto", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    distances: {},
    counts: {},
    flags: {},
  };

  const out = buildCardAiDetails(parsed, context);
  assert.ok(
    out.metShould.some((item) =>
      item.toLowerCase().includes("zona mais tranquila (sem bares por perto)")
    )
  );
});

test("diferenciais: FOOD_BAR_MIN_M lte satisfeito -> bares por perto", () => {
  const parsed = {
    lifestyleIntents: { NIGHTLIFE: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = {
    distances: { FOOD_BAR_MIN_M: 80 },
    counts: {},
    flags: {},
  };

  const out = buildCardAiDetails(parsed, context);
  assert.ok(out.metShould.includes("Bares por perto"));
});

test("diferenciais: FOOD_NIGHTCLUB_MIN_M gte com n/a em QUIET -> sem discotecas por perto", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_NIGHTCLUB_MIN_M", operator: "gte", value: 250, weight: 2 }],
    avoid: [],
  };
  const context = {
    distances: {},
    counts: {},
    flags: {},
  };

  const out = buildCardAiDetails(parsed, context);
  assert.ok(
    out.metShould.some((item) =>
      item.toLowerCase().includes("zona mais tranquila (sem discotecas por perto)")
    )
  );
});

test("diferenciais: FOOD_NIGHTCLUB_MIN_M lte satisfeito -> discotecas por perto", () => {
  const parsed = {
    lifestyleIntents: { NIGHTLIFE: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_NIGHTCLUB_MIN_M", operator: "lte", value: 250, weight: 2 }],
    avoid: [],
  };
  const context = {
    distances: { FOOD_NIGHTCLUB_MIN_M: 100 },
    counts: {},
    flags: {},
  };

  const out = buildCardAiDetails(parsed, context);
  assert.ok(out.metShould.includes("Discotecas por perto"));
});

test("QUIET + FOOD_BAR_MIN_M gte + ok + n/a -> Ambiente calmo à noite", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = { distances: {}, counts: {}, flags: {} };
  const out = buildCardAiDetails(parsed, context);
  assert.ok(out.metShould.includes("Ambiente calmo à noite"));
  assert.ok(!out.metShould.includes("Bares por perto"));
});

test("NIGHTLIFE + FOOD_BAR_MIN_M lte + ok -> Bares por perto", () => {
  const parsed = {
    lifestyleIntents: { NIGHTLIFE: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = { distances: { FOOD_BAR_MIN_M: 120 }, counts: {}, flags: {} };
  const out = buildCardAiDetails(parsed, context);
  assert.ok(out.metShould.includes("Bares por perto"));
});

test("QUIET + gte falhou -> warning em Pontos de atenção", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [{ featureKey: "FOOD_BAR_MIN_M", operator: "gte", value: 150, weight: 2 }],
    avoid: [],
  };
  const context = { distances: { FOOD_BAR_MIN_M: 90 }, counts: {}, flags: {} };
  const out = buildCardAiDetails(parsed, context);
  assert.ok(
    out.attention.some((item) =>
      item.toLowerCase().includes("pode haver mais movimento à noite")
    )
  );
});

test("Sem falhas -> Sem alerta relevante", () => {
  const parsed = {
    lifestyleIntents: { WALKABLE: 0.9 },
    must: [],
    should: [],
    avoid: [],
  };
  const context = { distances: {}, counts: {}, flags: {} };
  const out = buildCardAiDetails(parsed, context);
  assert.deepEqual(out.attention, ["Sem alerta relevante"]);
});

test("prioridade do perfil principal (QUIET > NIGHTLIFE > ...)", () => {
  const quietFirst = getCardProfileContext({
    lifestyleIntents: { QUIET: 0.8, NIGHTLIFE: 0.95, FAMILY: 0.95 },
  });
  assert.equal(quietFirst.profile, "QUIET");
  assert.equal(quietFirst.header, "Alinhado ao seu perfil tranquilo");

  const nightlife = getCardProfileContext({
    lifestyleIntents: { NIGHTLIFE: 0.75, FAMILY: 0.9 },
  });
  assert.equal(nightlife.profile, "NIGHTLIFE");

  const balanced = getCardProfileContext({
    lifestyleIntents: { QUIET: 0.6, NIGHTLIFE: 0.65, FAMILY: 0.5 },
  });
  assert.equal(balanced.profile, "BALANCED");
  assert.equal(balanced.header, "Alinhado ao seu perfil");
});
