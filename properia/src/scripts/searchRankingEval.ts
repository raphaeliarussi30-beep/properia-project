import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

type EvalCase = {
  id: string;
  prompt: string;
  expected: {
    mustFeatureKeys?: string[];
    shouldFeatureKeys?: string[];
    mustOrShouldFeatureKeys?: string[];
    avoidFeatureKeys?: string[];
    requiredPropertyFeatures?: string[];
    preferredOrRequiredPropertyFeatures?: string[];
    avoidedPropertyFeatures?: string[];
  };
};

type ApiResponse = {
  debugQuery?: Record<string, unknown>;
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
    listing?: { id?: string; title?: string };
    matchScore?: number;
    reasons?: string[];
  }>;
};

const BASE_URL = process.env.SEARCH_EVAL_BASE_URL ?? "http://localhost:3000";
const FIXTURE_PATH = path.join(
  process.cwd(),
  "src/lib/search/__fixtures__/rankingEval.prompts.json"
);

const hasAll = (pool: string[], expected: string[]) =>
  expected.every((item) => pool.includes(item));

const safeFeatureKeys = (list?: Array<{ featureKey?: string }>) =>
  (list ?? []).map((item) => item.featureKey ?? "").filter(Boolean);

const safeStringArray = (values?: string[]) => (values ?? []).filter(Boolean);

const main = async () => {
  const raw = fs.readFileSync(FIXTURE_PATH, "utf-8");
  const cases = JSON.parse(raw) as EvalCase[];

  assert.ok(Array.isArray(cases), "fixtures inválidas");
  assert.ok(cases.length > 0, "sem casos para avaliar");

  const startedAt = new Date().toISOString();
  const reportRows: Array<Record<string, unknown>> = [];
  let passCount = 0;

  for (const item of cases) {
    const url = `${BASE_URL}/api/search/listings?q=${encodeURIComponent(
      item.prompt
    )}&page=1&limit=5`;
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      reportRows.push({
        id: item.id,
        prompt: item.prompt,
        ok: false,
        error: `HTTP_${res.status}`,
      });
      continue;
    }

    const payload = (await res.json()) as ApiResponse;
    const mustKeys = safeFeatureKeys(payload.intentForCard?.must);
    const shouldKeys = safeFeatureKeys(payload.intentForCard?.should);
    const avoidKeys = safeFeatureKeys(payload.intentForCard?.avoid);
    const requiredFeatures = safeStringArray(
      payload.intentForCard?.requiredPropertyFeatures
    );
    const preferredFeatures = safeStringArray(
      payload.intentForCard?.preferredPropertyFeatures
    );
    const avoidedFeatures = safeStringArray(
      payload.intentForCard?.avoidedPropertyFeatures
    );

    const checks: Record<string, boolean> = {};
    if (item.expected.mustFeatureKeys?.length) {
      checks.mustFeatureKeys = hasAll(mustKeys, item.expected.mustFeatureKeys);
    }
    if (item.expected.shouldFeatureKeys?.length) {
      checks.shouldFeatureKeys = hasAll(shouldKeys, item.expected.shouldFeatureKeys);
    }
    if (item.expected.mustOrShouldFeatureKeys?.length) {
      const union = [...mustKeys, ...shouldKeys];
      checks.mustOrShouldFeatureKeys = hasAll(union, item.expected.mustOrShouldFeatureKeys);
    }
    if (item.expected.avoidFeatureKeys?.length) {
      checks.avoidFeatureKeys = hasAll(avoidKeys, item.expected.avoidFeatureKeys);
    }
    if (item.expected.requiredPropertyFeatures?.length) {
      checks.requiredPropertyFeatures = hasAll(
        requiredFeatures,
        item.expected.requiredPropertyFeatures
      );
    }
    if (item.expected.preferredOrRequiredPropertyFeatures?.length) {
      const union = [...requiredFeatures, ...preferredFeatures];
      checks.preferredOrRequiredPropertyFeatures = hasAll(
        union,
        item.expected.preferredOrRequiredPropertyFeatures
      );
    }
    if (item.expected.avoidedPropertyFeatures?.length) {
      checks.avoidedPropertyFeatures = hasAll(
        avoidedFeatures,
        item.expected.avoidedPropertyFeatures
      );
    }

    const checkValues = Object.values(checks);
    const ok = checkValues.length === 0 ? true : checkValues.every(Boolean);
    if (ok) passCount += 1;

    reportRows.push({
      id: item.id,
      prompt: item.prompt,
      ok,
      checks,
      debugQuery: payload.debugQuery ?? null,
      topResults: (payload.results ?? []).slice(0, 3).map((r, index) => ({
        rank: index + 1,
        listingId: r.listing?.id ?? null,
        title: r.listing?.title ?? null,
        matchScore: r.matchScore ?? null,
        reasons: r.reasons ?? [],
      })),
    });
  }

  const finishedAt = new Date().toISOString();
  const summary = {
    startedAt,
    finishedAt,
    baseUrl: BASE_URL,
    totalCases: cases.length,
    passedCases: passCount,
    failedCases: cases.length - passCount,
    passRate: Number(((passCount / cases.length) * 100).toFixed(2)),
  };

  const report = {
    summary,
    rows: reportRows,
  };

  const reportsDir = path.join(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });
  const filePath = path.join(
    reportsDir,
    `search-ranking-eval-${Date.now()}.json`
  );
  fs.writeFileSync(filePath, JSON.stringify(report, null, 2), "utf-8");

  console.log("search ranking eval completed");
  console.log(`baseUrl: ${BASE_URL}`);
  console.log(
    `passRate: ${summary.passRate}% (${summary.passedCases}/${summary.totalCases})`
  );
  console.log(`report: ${filePath}`);
};

main().catch((error) => {
  console.error("search ranking eval failed");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
