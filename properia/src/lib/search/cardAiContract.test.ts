import { test } from "node:test";
import assert from "node:assert/strict";

import { buildCardAiDetails } from "./cardAiSummary";

test("card details keeps MUST in Requisitos cumpridos", () => {
  const parsed = {
    lifestyleIntents: {},
    propertyIntents: {},
    must: [
      {
        type: "MUST",
        featureKey: "HEALTH_PHARMACY_MIN_M",
        operator: "lte",
        value: 800,
        weight: 3,
      },
    ],
    should: [],
    avoid: [],
    requiredPropertyFeatures: [],
    preferredPropertyFeatures: [],
    avoidedPropertyFeatures: [],
  };

  const listing = {
    distances: { HEALTH_PHARMACY_MIN_M: 160 },
    counts: {},
    flags: {},
    matchPercent: 80,
  };

  const details = buildCardAiDetails(parsed, listing);
  assert.ok(details.metMust.some((item) => item.toLowerCase().includes("farm")), details.metMust.join(" | "));
});
