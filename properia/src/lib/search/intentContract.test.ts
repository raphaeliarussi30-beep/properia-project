import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildIntentForCardV1,
  type IntentForCardV1,
  type ParserIntentContractInput,
} from "./intentContract";

type GoldenCase = {
  name: string;
  input: ParserIntentContractInput;
  expected: IntentForCardV1;
};

const fixturesPath = path.join(
  process.cwd(),
  "src/lib/search/__fixtures__/intentContract.golden.json"
);
const fixtureCases = JSON.parse(fs.readFileSync(fixturesPath, "utf-8")) as GoldenCase[];

test("intentForCard v1 golden contract", () => {
  for (const fixture of fixtureCases) {
    const actual = buildIntentForCardV1(fixture.input);
    assert.deepEqual(actual, fixture.expected, fixture.name);
  }
});
