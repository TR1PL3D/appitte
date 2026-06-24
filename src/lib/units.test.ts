// Tests for unit-aware quantity merging (APP-13).
// Run with: node --test src/lib/units.test.ts  (Node >= 22 strips TS types)

import assert from "node:assert/strict";
import { test } from "node:test";

import { mergeAmounts, normalizeUnit, subtractAmounts } from "./units.ts";

test("normalizeUnit lowercases, trims, and de-aliases spellings", () => {
  assert.equal(normalizeUnit("  G "), "g");
  assert.equal(normalizeUnit("grams"), "g");
  assert.equal(normalizeUnit("Kilograms"), "kg");
  assert.equal(normalizeUnit("litres"), "l");
  assert.equal(normalizeUnit(null), null);
  assert.equal(normalizeUnit(""), null);
  // Unknown cooking units pass through untouched (lowercased).
  assert.equal(normalizeUnit("Clove"), "clove");
});

test("merges mass units into the largest clean unit", () => {
  // 400 g + 1 kg = 1400 g -> 1.4 kg
  assert.deepEqual(
    mergeAmounts([
      { quantity: 400, unit: "g" },
      { quantity: 1, unit: "kg" },
    ]),
    [{ quantity: 1.4, unit: "kg" }],
  );
});

test("keeps mass below 1 kg in grams", () => {
  assert.deepEqual(
    mergeAmounts([
      { quantity: 200, unit: "g" },
      { quantity: 300, unit: "g" },
    ]),
    [{ quantity: 500, unit: "g" }],
  );
});

test("merges volume units (ml + l) into litres", () => {
  // 250 ml + 1 l = 1250 ml -> 1.25 l
  assert.deepEqual(
    mergeAmounts([
      { quantity: 250, unit: "ml" },
      { quantity: 1, unit: "l" },
    ]),
    [{ quantity: 1.25, unit: "l" }],
  );
});

test("keeps incompatible cooking/count units separate, summed per unit", () => {
  const merged = mergeAmounts([
    { quantity: 2, unit: "clove" },
    { quantity: 3, unit: "clove" },
    { quantity: 1, unit: "tbsp" },
    { quantity: 2, unit: null },
  ]);
  assert.deepEqual(merged, [
    { quantity: 5, unit: "clove" },
    { quantity: 1, unit: "tbsp" },
    { quantity: 2, unit: null },
  ]);
});

test("mass and count amounts on the same ingredient coexist", () => {
  // e.g. 500 g + 1 can — distinct dimensions, both shown.
  const merged = mergeAmounts([
    { quantity: 500, unit: "g" },
    { quantity: 1, unit: "can" },
  ]);
  assert.deepEqual(merged, [
    { quantity: 1, unit: "can" },
    { quantity: 500, unit: "g" },
  ]);
});

test("subtractAmounts removes what you already have, leaving the shortfall", () => {
  // Need 1.4 kg, have 400 g -> buy 1 kg.
  assert.deepEqual(
    subtractAmounts(
      [{ quantity: 1.4, unit: "kg" }],
      [{ quantity: 400, unit: "g" }],
    ),
    [{ quantity: 1, unit: "kg" }],
  );
});

test("subtractAmounts drops an amount fully covered by what you have", () => {
  assert.deepEqual(
    subtractAmounts(
      [{ quantity: 200, unit: "g" }],
      [{ quantity: 1, unit: "kg" }],
    ),
    [],
  );
});

test("subtractAmounts leaves unrelated units untouched", () => {
  assert.deepEqual(
    subtractAmounts(
      [
        { quantity: 5, unit: "clove" },
        { quantity: 500, unit: "g" },
      ],
      [{ quantity: 2, unit: "clove" }],
    ),
    [
      { quantity: 3, unit: "clove" },
      { quantity: 500, unit: "g" },
    ],
  );
});

test("ignores non-finite quantities", () => {
  assert.deepEqual(
    mergeAmounts([
      { quantity: NaN, unit: "g" },
      { quantity: 100, unit: "g" },
    ]),
    [{ quantity: 100, unit: "g" }],
  );
});
