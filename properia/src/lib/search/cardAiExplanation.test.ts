import { test } from "node:test";
import assert from "node:assert/strict";

import { buildCardAiExplanation } from "./cardAiExplanation";

test("family/quiet/commute/walkable - gera headline, bullets e insight familiar", () => {
  const parsed = {
    lifestyleIntents: { FAMILY: 1, QUIET: 0.8, COMMUTE: 0.7, WALKABLE: 0.8 },
    must: [
      { featureKey: "EDUCATION_SCHOOL_MIN_M", operator: "lte", value: 1200, weight: 2 },
    ],
    should: [
      { featureKey: "TRANSPORT_METRO_MIN_M", operator: "lte", value: 900, weight: 2 },
      { featureKey: "SHOP_SUPERMARKET_MIN_M", operator: "lte", value: 800, weight: 2 },
      { featureKey: "LEISURE_PARK_COUNT_1000M", operator: "gte", value: 2, weight: 1 },
    ],
    avoid: [],
  };
  const listing = {
    rankPercentile: 12,
    distances: {
      EDUCATION_SCHOOL_MIN_M: 450,
      TRANSPORT_METRO_MIN_M: 380,
      SHOP_SUPERMARKET_MIN_M: 320,
      LEISURE_PARK_MIN_M: 400,
    },
    counts: { LEISURE_PARK_COUNT_1000M: 3 },
    flags: {},
  };

  const result = buildCardAiExplanation(parsed, listing, "pt-PT");
  assert.equal(result.headline, "Top 12% para o seu perfil");
  assert.ok(result.bullets.length <= 3);
  assert.ok(result.bullets.some((b) => b.toLowerCase().includes("escola")));
  assert.ok(result.insight?.includes("família"));
});

test("beach/car/nightlife avoid - destaca praia e mobilidade de carro", () => {
  const parsed = {
    lifestyleIntents: { BEACH: 1, CAR_FRIENDLY: 1, NIGHTLIFE: 0.1 },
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
  const listing = {
    matchPercent: 88,
    distances: {
      BEACH_MIN_M: 700,
      ROAD_MOTORWAY_LINK_MIN_M: 950,
      AMENITY_PARKING_MIN_M: 280,
      FOOD_BAR_MIN_M: 1200,
      FOOD_NIGHTCLUB_MIN_M: 1800,
    },
    flags: {},
  };

  const result = buildCardAiExplanation(parsed, listing, "pt-PT");
  assert.equal(result.headline, "88% compatível com seu pedido");
  assert.ok(result.bullets.some((b) => b.toLowerCase().includes("praia")));
  assert.ok(result.insight?.toLowerCase().includes("carro"));
  assert.equal(result.warning, undefined);
});

test("investor/short term rental - gera insight de rentabilização", () => {
  const parsed = {
    lifestyleIntents: { INVESTOR: 0.9, SHORT_TERM_RENTAL: 0.9 },
    must: [],
    should: [{ featureKey: "TOURISM_SPOTS_COUNT_1500M", operator: "gte", value: 3, weight: 2 }],
    avoid: [],
  };
  const listing = {
    score: { matchPercent: 79 },
    counts: {
      TOURISM_SPOTS_COUNT_1500M: 6,
      FOOD_RESTAURANT_COUNT_1000M: 12,
    },
    flags: {},
  };

  const result = buildCardAiExplanation(parsed, listing, "pt-PT");
  assert.ok(result.insight?.toLowerCase().includes("rentabil"));
  assert.ok(result.bullets.some((b) => b.toLowerCase().includes("tur")));
});

test("luxury/piscina/vista mar - prioriza features premium", () => {
  const parsed = {
    propertyIntents: { LUXURY: 0.95 },
    requiredPropertyFeatures: ["GARAGEM"],
    preferredPropertyFeatures: ["PISCINA", "VISTA_MAR"],
    must: [{ featureKey: "LISTING_HAS_GARAGEM", operator: "eq", value: true, weight: 3 }],
    should: [
      { featureKey: "LISTING_HAS_PISCINA", operator: "eq", value: true, weight: 2 },
      { featureKey: "LISTING_HAS_VISTA_MAR", operator: "eq", value: true, weight: 2 },
    ],
    avoid: [],
  };
  const listing = {
    rankPercentile: 7,
    flags: {
      LISTING_HAS_GARAGEM: true,
      LISTING_HAS_PISCINA: true,
      LISTING_HAS_VISTA_MAR: true,
      LISTING_HAS_CONDOMINIO: true,
    },
  };

  const result = buildCardAiExplanation(parsed, listing, "pt-PT");
  assert.equal(result.headline, "Top 7% para o seu perfil");
  assert.ok(result.bullets.some((b) => b.toLowerCase().includes("garagem")));
  assert.ok(result.bullets.some((b) => b.toLowerCase().includes("vista mar")));
  assert.ok(result.insight?.toLowerCase().includes("premium"));
});

test("avoid violado - gera warning com bares muito próximos", () => {
  const parsed = {
    lifestyleIntents: { QUIET: 0.9 },
    must: [],
    should: [],
    avoid: [{ featureKey: "FOOD_BAR_MIN_M", operator: "lte", value: 400, weight: 2 }],
  };
  const listing = {
    matchPercent: 65,
    distances: { FOOD_BAR_MIN_M: 120 },
    flags: {},
  };

  const result = buildCardAiExplanation(parsed, listing, "pt-PT");
  assert.ok(result.warning?.startsWith("⚠"));
  assert.ok(result.warning?.toLowerCase().includes("bares muito próximos"));
});

test("should não atendido - hospital longe vira ponto de atenção", () => {
  const parsed = {
    lifestyleIntents: { HEALTHCARE: 0.9 },
    must: [],
    should: [{ featureKey: "HEALTH_HOSPITAL_MIN_M", operator: "lte", value: 2000, weight: 3 }],
    avoid: [],
  };
  const listing = {
    score: { matchPercent: 72 },
    distances: { HEALTH_HOSPITAL_MIN_M: 4800 },
    flags: {},
  };

  const result = buildCardAiExplanation(parsed, listing, "pt-PT");
  assert.ok(result.warning?.startsWith("⚠"));
  assert.ok(result.warning?.toLowerCase().includes("hospital"));
});

