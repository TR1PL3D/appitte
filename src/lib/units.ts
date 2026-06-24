// Unit-aware quantity merging for the shopping list (APP-13).
//
// Recipes carry { quantity, unit } amounts. When the same ingredient shows up
// across several meals we want to SUM amounts that share a physical dimension —
// 400 g + 1 kg should read "1.4 kg", 250 ml + 1 l should read "1.25 l" — while
// leaving cooking/count units (cup, tbsp, tsp, clove, can…) summed per unit,
// since those don't convert cleanly. Unit-less amounts ("2 tomatoes") sum on
// their own track. This module is pure and dependency-free so it can be
// unit-tested directly with `node --test`.

export type Amount = { quantity: number; unit: string | null };

// Convertible units -> the physical dimension and the factor to that
// dimension's base unit (grams for mass, millilitres for volume).
type Conversion = { dim: "mass" | "volume"; toBase: number };

const CONVERSIONS: Record<string, Conversion> = {
  mg: { dim: "mass", toBase: 0.001 },
  g: { dim: "mass", toBase: 1 },
  kg: { dim: "mass", toBase: 1000 },
  ml: { dim: "volume", toBase: 1 },
  cl: { dim: "volume", toBase: 10 },
  dl: { dim: "volume", toBase: 100 },
  l: { dim: "volume", toBase: 1000 },
};

// Per dimension, the display "ladder" (largest unit first). We render a summed
// total in the largest unit it reaches cleanly, so 1400 g -> "1.4 kg".
const DISPLAY_LADDER: Record<string, { unit: string; toBase: number }[]> = {
  mass: [
    { unit: "kg", toBase: 1000 },
    { unit: "g", toBase: 1 },
  ],
  volume: [
    { unit: "l", toBase: 1000 },
    { unit: "ml", toBase: 1 },
  ],
};

// Spelled-out / plural unit spellings -> the canonical token used above.
const ALIASES: Record<string, string> = {
  gram: "g",
  grams: "g",
  gramme: "g",
  grammes: "g",
  kilogram: "kg",
  kilograms: "kg",
  kilo: "kg",
  kilos: "kg",
  milligram: "mg",
  milligrams: "mg",
  milliliter: "ml",
  milliliters: "ml",
  millilitre: "ml",
  millilitres: "ml",
  liter: "l",
  liters: "l",
  litre: "l",
  litres: "l",
  centiliter: "cl",
  centilitre: "cl",
  deciliter: "dl",
  decilitre: "dl",
};

/** Canonicalize a unit string for grouping (lowercase, trimmed, de-aliased). */
export function normalizeUnit(unit: string | null | undefined): string | null {
  if (unit == null) return null;
  const u = unit.trim().toLowerCase();
  if (!u) return null;
  return ALIASES[u] ?? u;
}

// Round to 2 decimals and drop binary float noise (1.4000000001 -> 1.4).
function roundQty(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatBase(dim: string, base: number): Amount {
  const ladder = DISPLAY_LADDER[dim];
  const rung =
    ladder.find((r) => Math.abs(base) >= r.toBase) ?? ladder[ladder.length - 1];
  return { quantity: roundQty(base / rung.toBase), unit: rung.unit };
}

// Stable ordering: by unit alphabetically, unit-less amounts last.
function sortAmounts(amounts: Amount[]): Amount[] {
  return amounts.sort((a, b) => (a.unit ?? "￿").localeCompare(b.unit ?? "￿"));
}

/**
 * Sum a list of raw amounts, merging anything that shares a physical dimension
 * (mass / volume) into a single readable amount and summing everything else
 * per distinct unit. Non-finite quantities are ignored.
 */
export function mergeAmounts(amounts: Amount[]): Amount[] {
  const dimBase: Record<string, number> = {}; // dimension -> total in base unit
  const byUnit = new Map<string | null, number>(); // non-convertible + unit-less

  for (const { quantity, unit } of amounts) {
    if (!Number.isFinite(quantity)) continue;
    const u = normalizeUnit(unit);
    const conv = u ? CONVERSIONS[u] : undefined;
    if (conv) {
      dimBase[conv.dim] = (dimBase[conv.dim] ?? 0) + quantity * conv.toBase;
    } else {
      byUnit.set(u, (byUnit.get(u) ?? 0) + quantity);
    }
  }

  const out: Amount[] = [];
  for (const dim of Object.keys(dimBase))
    out.push(formatBase(dim, dimBase[dim]));
  for (const [unit, quantity] of byUnit)
    out.push({ quantity: roundQty(quantity), unit });
  return sortAmounts(out);
}

/**
 * Subtract `have` amounts from `from`, merging compatible units. Amounts that
 * drop to zero or below are removed entirely (you have enough). A `have` unit
 * with no compatible match in `from` simply has no effect.
 */
export function subtractAmounts(from: Amount[], have: Amount[]): Amount[] {
  const merged = mergeAmounts([
    ...from,
    ...have.map((a) => ({ quantity: -a.quantity, unit: a.unit })),
  ]);
  return merged.filter((a) => a.quantity > 1e-9);
}
