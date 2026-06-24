// Tests for the shopping-list aggregation (APP-7).
// Run with: node --test src/lib/shoppingList.test.ts  (Node >= 22 strips TS types)

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildShoppingList,
  formatQuantity,
  normalizeIngredient,
  toDisplayName,
  toPlainText,
} from "./shoppingList.ts";

// Structured recipe shapes — only the fields buildShoppingList reads.
const RECIPES = [
  {
    id: "pasta",
    title: "Garlic Pasta",
    ingredients: [
      { name: "pasta", quantity: 200, unit: "g" },
      { name: "garlic", quantity: 2, unit: "clove" },
      { name: "olive oil", quantity: 1, unit: "tbsp" },
    ],
  },
  {
    id: "stirfry",
    title: "Veg Stir-Fry",
    ingredients: [
      { name: "garlic", quantity: 3, unit: "clove" },
      { name: "broccoli", quantity: 1, unit: "head" },
      { name: "Soy Sauce", quantity: 2, unit: "tbsp" },
    ],
  },
  {
    id: "salad",
    title: "Greek Salad",
    ingredients: [
      { name: "tomato", quantity: 2, unit: null },
      { name: "olive  oil", quantity: 2, unit: "tbsp" },
    ],
  },
  {
    id: "roast",
    title: "Big Roast",
    ingredients: [{ name: "potato", quantity: 800, unit: "g" }],
  },
  {
    id: "mash",
    title: "Mash",
    ingredients: [{ name: "potato", quantity: 1, unit: "kg" }],
  },
] as never[];

function planWith(...idsPerDay: string[][]) {
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  const plan: Record<string, string[]> = {};
  days.forEach((d, i) => (plan[d] = idsPerDay[i] ?? []));
  return plan as never;
}

test("normalizeIngredient lowercases and collapses whitespace", () => {
  assert.equal(normalizeIngredient("  Olive   Oil "), "olive oil");
  assert.equal(normalizeIngredient("Soy Sauce"), "soy sauce");
});

test("toDisplayName title-cases", () => {
  assert.equal(toDisplayName("olive oil"), "Olive Oil");
  assert.equal(toDisplayName("garlic"), "Garlic");
});

test("formatQuantity renders summed amounts, joining distinct units", () => {
  assert.equal(formatQuantity([{ quantity: 9, unit: "clove" }]), "9 clove");
  assert.equal(
    formatQuantity([
      { quantity: 400, unit: "g" },
      { quantity: 2, unit: "can" },
    ]),
    "400 g + 2 can",
  );
  assert.equal(formatQuantity([{ quantity: 3, unit: null }]), "3");
  assert.equal(formatQuantity([]), "");
});

test("aggregates and de-duplicates ingredients across the week", () => {
  const list = buildShoppingList(planWith(["pasta"], ["stirfry"]), RECIPES);
  const names = list.map((e) => e.name);
  // garlic appears in both recipes but only once on the list.
  assert.deepEqual(names, [
    "Broccoli",
    "Garlic",
    "Olive Oil",
    "Pasta",
    "Soy Sauce",
  ]);
});

test("sums quantities for the same ingredient across meals", () => {
  // garlic: 2 cloves (pasta) + 3 cloves (stirfry) = 5 cloves.
  const list = buildShoppingList(planWith(["pasta", "stirfry"]), RECIPES);
  const garlic = list.find((e) => e.key === "garlic")!;
  assert.deepEqual(garlic.amounts, [{ quantity: 5, unit: "clove" }]);
  assert.equal(formatQuantity(garlic.amounts), "5 clove");
});

test("counts how many meals need each ingredient and which recipes", () => {
  const list = buildShoppingList(planWith(["pasta", "stirfry"]), RECIPES);
  const garlic = list.find((e) => e.key === "garlic")!;
  assert.equal(garlic.mealCount, 2);
  assert.deepEqual(garlic.recipes, ["Garlic Pasta", "Veg Stir-Fry"]);
});

test("treats different spacings/casing as the same ingredient", () => {
  // "olive oil" (pasta) and "olive  oil" (salad) collapse to one entry, summed.
  const list = buildShoppingList(planWith(["pasta", "salad"]), RECIPES);
  const oil = list.filter((e) => e.key === "olive oil");
  assert.equal(oil.length, 1);
  assert.equal(oil[0].mealCount, 2);
  assert.deepEqual(oil[0].amounts, [{ quantity: 3, unit: "tbsp" }]);
});

test("a recipe planned twice counts as two meals and doubles quantities", () => {
  const list = buildShoppingList(planWith(["pasta", "pasta"]), RECIPES);
  const garlic = list.find((e) => e.key === "garlic")!;
  assert.equal(garlic.mealCount, 2);
  assert.deepEqual(garlic.amounts, [{ quantity: 4, unit: "clove" }]);
});

test("merges compatible units (g + kg) across meals into one amount", () => {
  // potato: 800 g (roast) + 1 kg (mash) = 1800 g -> 1.8 kg.
  const list = buildShoppingList(planWith(["roast", "mash"]), RECIPES);
  const potato = list.find((e) => e.key === "potato");
  assert.deepEqual(potato.amounts, [{ quantity: 1.8, unit: "kg" }]);
  assert.equal(formatQuantity(potato.amounts), "1.8 kg");
});

test("subtracts a quantified 'have', leaving only the shortfall", () => {
  // Need 1.8 kg potato, already have 500 g -> buy 1.3 kg.
  const list = buildShoppingList(planWith(["roast", "mash"]), RECIPES, [
    { name: "potato", quantity: 500, unit: "g" },
  ]);
  const potato = list.find((e) => e.key === "potato");
  assert.deepEqual(potato.amounts, [{ quantity: 1.3, unit: "kg" }]);
});

test("drops an ingredient fully covered by a quantified 'have'", () => {
  // Need 800 g potato, have 1 kg -> nothing to buy.
  const list = buildShoppingList(planWith(["roast"]), RECIPES, [
    { name: "potato", quantity: 1, unit: "kg" },
  ]);
  assert.equal(
    list.find((e) => e.key === "potato"),
    undefined,
  );
});

test("subtracts ingredients the user already has (case-insensitive)", () => {
  const list = buildShoppingList(planWith(["pasta"]), RECIPES, [
    "GARLIC",
    "olive oil",
  ]);
  assert.deepEqual(
    list.map((e) => e.name),
    ["Pasta"],
  );
});

test("skips unknown recipe ids defensively", () => {
  const list = buildShoppingList(
    planWith(["pasta", "does-not-exist"]),
    RECIPES,
  );
  assert.deepEqual(
    list.map((e) => e.name),
    ["Garlic", "Olive Oil", "Pasta"],
  );
});

test("plain-text export is one item per line with summed quantities", () => {
  const list = buildShoppingList(planWith(["salad"]), RECIPES);
  assert.equal(toPlainText(list), "- Olive Oil (2 tbsp)\n- Tomato (2)");
});

test("empty plan yields empty list and empty export", () => {
  const list = buildShoppingList(planWith(), RECIPES);
  assert.deepEqual(list, []);
  assert.equal(toPlainText(list), "");
});
