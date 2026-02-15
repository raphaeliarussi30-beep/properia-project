import { test } from "node:test";
import assert from "node:assert/strict";

import { analyzePrompt } from "./promptPipeline";

test("domain gating allows intent-only preference prompts", () => {
  const result = analyzePrompt("Prefiro silêncio e ambiente familiar");
  assert.equal(result.domain, "real_estate");
  assert.equal(result.needsClarification, true);
});

test("domain gating keeps non-domain queries blocked", () => {
  const result = analyzePrompt("porto weather");
  assert.equal(result.domain, "non_domain");
  assert.equal(result.needsClarification, false);
});
