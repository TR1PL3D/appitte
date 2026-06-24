"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Recipe } from "@/lib/recipes";
import {
  allIngredients,
  matchRecipes,
  normalizeIngredient,
  type RecipeMatch,
} from "@/lib/matching";
import { track } from "@/lib/analytics";

export default function PantryMatcher({ recipes }: { recipes: Recipe[] }) {
  const [pantry, setPantry] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  const suggestions = useMemo(() => allIngredients(recipes), [recipes]);
  const matches = useMemo(
    () => matchRecipes(pantry, recipes),
    [pantry, recipes],
  );

  const pantryKeys = useMemo(
    () => new Set(pantry.map(normalizeIngredient)),
    [pantry],
  );

  // Funnel step 1→2: fire once the first match surfaces for this pantry.
  const matchesSeen = useRef(false);
  useEffect(() => {
    if (matches.length > 0 && !matchesSeen.current) {
      matchesSeen.current = true;
      track("matches_viewed", { count: matches.length });
    }
  }, [matches.length]);

  function addIngredient(raw: string) {
    const value = raw.trim();
    if (!value) return;
    const key = normalizeIngredient(value);
    if (pantryKeys.has(key)) {
      setDraft("");
      return;
    }
    setPantry((prev) => {
      const next = [...prev, value];
      track("fridge_submitted", { ingredients: next.length });
      return next;
    });
    setDraft("");
  }

  function removeIngredient(name: string) {
    setPantry((prev) => prev.filter((i) => i !== name));
  }

  // Quick-add chips: popular seed ingredients the user hasn't picked yet.
  const quickAdd = suggestions
    .filter((s) => !pantryKeys.has(normalizeIngredient(s)))
    .slice(0, 14);

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12 font-sans">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          What&apos;s in your kitchen?
        </h1>
        <p className="mt-3 text-base text-black/60 dark:text-white/60">
          Add the ingredients you already have — we&apos;ll rank recipes by how
          much you can cook right now.
        </p>
      </header>

      <div className="rounded-2xl border border-black/10 bg-white/60 p-5 shadow-sm dark:border-white/15 dark:bg-white/5">
        <label htmlFor="ingredient" className="sr-only">
          Add an ingredient
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addIngredient(draft);
          }}
          className="flex gap-2"
        >
          <input
            id="ingredient"
            list="ingredient-suggestions"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. garlic, eggs, rice…"
            autoComplete="off"
            className="h-11 flex-1 rounded-full border border-black/15 bg-white px-4 text-base outline-none focus:border-emerald-500 dark:border-white/20 dark:bg-black/30"
          />
          <datalist id="ingredient-suggestions">
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <button
            type="submit"
            className="h-11 rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
          >
            Add
          </button>
        </form>

        {pantry.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {pantry.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => removeIngredient(name)}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-900 transition-colors hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-100"
                  aria-label={`Remove ${name}`}
                >
                  {name}
                  <span aria-hidden className="text-emerald-700/70">
                    ✕
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {quickAdd.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium tracking-wide text-black/40 uppercase dark:text-white/40">
              Quick add
            </p>
            <ul className="flex flex-wrap gap-2">
              {quickAdd.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => addIngredient(s)}
                    className="rounded-full border border-black/10 px-3 py-1 text-sm text-black/70 transition-colors hover:border-emerald-400 hover:text-emerald-700 dark:border-white/15 dark:text-white/70"
                  >
                    + {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <section className="mt-10">
        {pantry.length === 0 ? (
          <p className="text-center text-black/50 dark:text-white/50">
            Add a few ingredients to see what you can cook.
          </p>
        ) : matches.length === 0 ? (
          <p className="text-center text-black/50 dark:text-white/50">
            No matching recipes yet — try adding a common staple like garlic,
            onion, or rice.
          </p>
        ) : (
          <>
            <h2 className="mb-4 text-sm font-medium tracking-wide text-black/50 uppercase dark:text-white/50">
              {matches.length} recipe{matches.length === 1 ? "" : "s"} you can
              (almost) make
            </h2>
            <ul className="flex flex-col gap-4">
              {matches.map((match) => (
                <RecipeMatchCard key={match.recipe.id} match={match} />
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function RecipeMatchCard({ match }: { match: RecipeMatch }) {
  const { recipe, haveCount, totalCount, missing, matchRatio } = match;
  const pct = Math.round(matchRatio * 100);
  return (
    <li>
      <Link
        href={`/recipes/${recipe.id}`}
        className="block rounded-2xl border border-black/10 bg-white/60 p-5 transition-colors hover:border-emerald-400 dark:border-white/15 dark:bg-white/5"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">{recipe.title}</h3>
            <p className="mt-1 text-sm text-black/60 dark:text-white/60">
              {recipe.description}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-emerald-600 px-3 py-1 text-sm font-semibold text-white">
            {haveCount}/{totalCount}
          </span>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="mt-3 text-sm text-black/70 dark:text-white/70">
          You have <strong>{haveCount}</strong> of <strong>{totalCount}</strong>{" "}
          ingredients
          {missing.length > 0 && (
            <>
              {" "}
              · still need{" "}
              <span className="text-amber-700 dark:text-amber-400">
                {missing.join(", ")}
              </span>
            </>
          )}
          .
        </p>

        <p className="mt-2 text-xs text-black/40 dark:text-white/40">
          {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min · serves{" "}
          {recipe.servings} · {recipe.tags.join(", ")}
        </p>
      </Link>
    </li>
  );
}
