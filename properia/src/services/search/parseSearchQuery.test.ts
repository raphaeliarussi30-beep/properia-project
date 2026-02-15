import { test } from "node:test";
import assert from "node:assert/strict";

import { parseSearchQuery } from "./parseSearchQuery";

process.env.SEARCH_PARSER_LLM = "false";

test("parseSearchQuery - apartamento T2 no Porto", async () => {
  const intent = await parseSearchQuery("apartamento T2 no Porto");
  assert.equal(intent.hardFilters.location?.text, "porto");
  assert.equal(intent.hardFilters.rooms?.exact, 2);
  assert.equal(intent.hardFilters.propertyType?.value, "apartamento");
});

test("parseSearchQuery - apartamento com 2 quartos no porto", async () => {
  const intent = await parseSearchQuery("apartamento com 2 quartos no porto");
  assert.equal(intent.hardFilters.location?.text, "porto");
  assert.equal(intent.hardFilters.rooms?.exact, 2);
});

test("parseSearchQuery - apartamento com vista para o mar", async () => {
  const intent = await parseSearchQuery("apartamento com vista para o mar");
  assert.ok(intent.softPreferences.some((pref) => pref.value === "vista mar"));
});

test("parseSearchQuery - apartamento até 300k euros", async () => {
  const intent = await parseSearchQuery("apartamento até 300k euros");
  assert.equal(intent.hardFilters.price?.max, 300000);
});

test("parseSearchQuery - T2 perto do metro no Porto", async () => {
  const intent = await parseSearchQuery("T2 perto do metro no Porto");
  assert.equal(intent.hardFilters.rooms?.exact, 2);
  assert.equal(intent.hardFilters.location?.text, "porto");
  assert.ok(intent.softPreferences.some((pref) => pref.value === "metro"));
});

test("parseSearchQuery - arrendamento em Lisboa", async () => {
  const intent = await parseSearchQuery("arrendamento em Lisboa");
  assert.equal(intent.hardFilters.offerType?.value, "Arrendamento");
});

test("parseSearchQuery - zona animada com restaurantes", async () => {
  const intent = await parseSearchQuery("zona animada com restaurantes");
  assert.ok(intent.softPreferences.some((pref) => pref.key === "urban_lively"));
});

test("parseSearchQuery - vida noturna forte", async () => {
  const intent = await parseSearchQuery("vida noturna forte");
  assert.ok(
    intent.softPreferences.some(
      (pref) => pref.key === "nightlife_intent" && pref.value === "vida_noturna_forte"
    )
  );
});

test("parseSearchQuery - vida noturna moderada", async () => {
  const intent = await parseSearchQuery("vida noturna moderada");
  assert.ok(
    intent.softPreferences.some(
      (pref) => pref.key === "nightlife_intent" && pref.value === "vida_noturna_moderada"
    )
  );
});

test("parseSearchQuery - zona animada com cafes e restaurantes", async () => {
  const intent = await parseSearchQuery("zona animada com cafés e restaurantes");
  assert.ok(intent.softPreferences.some((pref) => pref.key === "urban_lively"));
  assert.ok(!intent.softPreferences.some((pref) => pref.key === "nightlife_intent"));
});

test("parseSearchQuery - vida noturna forte com bares e discotecas", async () => {
  const intent = await parseSearchQuery("vida noturna forte com bares e discotecas");
  assert.ok(
    intent.softPreferences.some(
      (pref) => pref.key === "nightlife_intent" && pref.value === "vida_noturna_forte"
    )
  );
});

test("parseSearchQuery - foodie restaurantes", async () => {
  const intent = await parseSearchQuery("foodie restaurantes");
  assert.ok(intent.softPreferences.some((pref) => pref.key === "urban_lively"));
});

test("parseSearchQuery - bares mas tranquilo", async () => {
  const intent = await parseSearchQuery("bares mas tranquilo");
  assert.ok(
    intent.softPreferences.some(
      (pref) => pref.key === "nightlife_intent" && pref.value === "vida_noturna_moderada"
    )
  );
});

test("parseSearchQuery - sem bares nao gera nightlife", async () => {
  const intent = await parseSearchQuery("zona tranquila e residencial, sem bares");
  assert.ok(!intent.softPreferences.some((pref) => pref.key === "nightlife_intent"));
});
