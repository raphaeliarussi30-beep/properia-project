import assert from "node:assert/strict";

type SearchApiResponse = {
  intent?: Record<string, unknown>;
  intentForCard?: {
    intentVersion?: string;
    must?: Array<{ featureKey?: string }>;
    should?: Array<{ featureKey?: string }>;
    avoid?: Array<{ featureKey?: string }>;
    requiredPropertyFeatures?: string[];
    preferredPropertyFeatures?: string[];
    avoidedPropertyFeatures?: string[];
  };
  results?: Array<{
    vectorScore?: number | null;
    reasons?: string[];
    poiMatchesByCategory?: Record<string, Array<{ name: string; distance: number }>>;
  }>;
};

const BASE_URL = process.env.SEARCH_E2E_BASE_URL ?? "http://localhost:3000";

const hasFeatureKey = (
  list: Array<{ featureKey?: string }> | undefined,
  featureKey: string
) => (list ?? []).some((item) => item.featureKey === featureKey);

const runCase = async (
  name: string,
  query: string,
  assertions: (payload: SearchApiResponse) => void
) => {
  const url = `${BASE_URL}/api/search/listings?q=${encodeURIComponent(query)}&page=1&limit=5`;
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  assert.equal(response.ok, true, `${name}: HTTP ${response.status}`);
  const payload = (await response.json()) as SearchApiResponse;

  assert.ok(payload.intent, `${name}: missing intent`);
  assert.ok(payload.intentForCard, `${name}: missing intentForCard`);
  assert.equal(payload.intentForCard?.intentVersion, "v1", `${name}: intentVersion mismatch`);

  for (const result of payload.results ?? []) {
    assert.equal(result.vectorScore ?? null, null, `${name}: vectorScore should be null`);
    assert.ok(Array.isArray(result.reasons), `${name}: reasons must be array`);
    assert.ok(
      result.poiMatchesByCategory && typeof result.poiMatchesByCategory === "object",
      `${name}: poiMatchesByCategory must be object`
    );
  }

  assertions(payload);
  console.log(`ok - ${name}`);
};

const main = async () => {
  await runCase(
    "must and avoid transport",
    "apartament T2 preciso perto de farmacia evitar bares",
    (payload) => {
      assert.equal(
        hasFeatureKey(payload.intentForCard?.must, "HEALTH_PHARMACY_MIN_M"),
        true,
        "must should contain HEALTH_PHARMACY_MIN_M"
      );
      assert.equal(
        hasFeatureKey(payload.intentForCard?.avoid, "FOOD_BAR_MIN_M"),
        true,
        "avoid should contain FOOD_BAR_MIN_M"
      );
    }
  );

  await runCase(
    "required property feature",
    "apartamento T2 preciso de varanda",
    (payload) => {
      const required = payload.intentForCard?.requiredPropertyFeatures ?? [];
      assert.equal(
        required.includes("VARANDA"),
        true,
        "requiredPropertyFeatures should include VARANDA"
      );
    }
  );

  await runCase(
    "metro intent present",
    "apartamento T2 perto do metro",
    (payload) => {
      const hasMetro =
        hasFeatureKey(payload.intentForCard?.must, "TRANSPORT_METRO_MIN_M") ||
        hasFeatureKey(payload.intentForCard?.should, "TRANSPORT_METRO_MIN_M");
      assert.equal(hasMetro, true, "must/should should contain TRANSPORT_METRO_MIN_M");
    }
  );
};

main()
  .then(() => {
    console.log("search contract e2e: all checks passed");
  })
  .catch((error) => {
    console.error("search contract e2e: failed");
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
