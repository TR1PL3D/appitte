"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getAllRecipes } from "@/lib/recipes";
import { emptyPlan, loadPlan, type MealPlan } from "@/lib/mealPlan";
import {
  buildShoppingList,
  formatQuantity,
  toPlainText,
  type ShoppingListEntry,
} from "@/lib/shoppingList";
import { useRef } from "react";
import { track } from "@/lib/analytics";

const HAVE_STORAGE_KEY = "appitte.shoppingHave.v1";

function loadHave(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HAVE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((k): k is string => typeof k === "string")
      : [];
  } catch {
    return [];
  }
}

function saveHave(keys: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HAVE_STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // Non-fatal: persistence is best-effort.
  }
}

export default function ShoppingListPage() {
  const [plan, setPlan] = useState<MealPlan>(emptyPlan);
  const [have, setHave] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);
  const [copied, setCopied] = useState(false);

  // Hydrate from localStorage after mount to avoid SSR/CSR mismatch.
  useEffect(() => {
    setPlan(loadPlan());
    setHave(new Set(loadHave()));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveHave([...have]);
  }, [have, hydrated]);

  // Full list of everything the week needs (ignoring "have"), so we can show
  // checked-off items struck through rather than hiding them entirely.
  const fullList = useMemo(
    () => buildShoppingList(plan, getAllRecipes()),
    [plan],
  );
  const toBuy = useMemo<ShoppingListEntry[]>(
    () => fullList.filter((e) => !have.has(e.key)),
    [fullList, have],
  );

  const totalMeals = useMemo(
    () => Object.values(plan).reduce((sum, ids) => sum + ids.length, 0),
    [plan],
  );

  // Funnel step 3: a non-empty list was generated from the week's plan.
  const listTracked = useRef(false);
  useEffect(() => {
    if (hydrated && fullList.length > 0 && !listTracked.current) {
      listTracked.current = true;
      track("shopping_list_generated", {
        items: fullList.length,
        meals: totalMeals,
      });
    }
  }, [hydrated, fullList.length, totalMeals]);

  function toggleHave(key: string) {
    setHave((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleCopy() {
    const text = toPlainText(toBuy);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked; fall back to a prompt the user can copy from.
      window.prompt("Copy your shopping list:", text);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div>
            <Link
              href="/planner"
              className="text-sm text-emerald-600 hover:underline"
            >
              ← Weekly planner
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Shopping list
            </h1>
          </div>
          <div className="text-right text-sm text-zinc-500 dark:text-zinc-400">
            <div className="font-medium text-zinc-900 dark:text-zinc-50">
              {toBuy.length} {toBuy.length === 1 ? "item" : "items"} to buy
            </div>
            <div className="text-xs">
              from {totalMeals} planned {totalMeals === 1 ? "meal" : "meals"}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-6">
        {/* Print heading — only visible on paper. */}
        <h1 className="mb-4 hidden text-2xl font-bold print:block">
          Appitte shopping list
        </h1>

        {hydrated && totalMeals === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
            <p className="text-zinc-500 dark:text-zinc-400">
              Your week is empty, so there&apos;s nothing to shop for yet.
            </p>
            <Link
              href="/planner"
              className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Plan some meals →
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleCopy}
                disabled={toBuy.length === 0}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                {copied ? "Copied!" : "Copy list"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={toBuy.length === 0}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                Print
              </button>
              {have.size > 0 && (
                <button
                  type="button"
                  onClick={() => setHave(new Set())}
                  className="ml-auto text-xs text-zinc-400 hover:text-emerald-600"
                >
                  Reset “have” ({have.size})
                </button>
              )}
            </div>

            <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400 print:hidden">
              Aggregated from every recipe on your week. Tick off what you
              already have to drop it from the list.
            </p>

            <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
              {fullList.map((entry) => {
                const checked = have.has(entry.key);
                const qty = formatQuantity(entry.amounts);
                return (
                  <li
                    key={entry.key}
                    className="flex items-center gap-3 px-4 py-2.5"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleHave(entry.key)}
                      aria-label={`Mark ${entry.name} as already have`}
                      className="h-4 w-4 shrink-0 accent-emerald-600 print:hidden"
                    />
                    <span
                      className={
                        checked
                          ? "text-zinc-400 line-through dark:text-zinc-600 print:hidden"
                          : "text-zinc-900 dark:text-zinc-50"
                      }
                    >
                      {entry.name}
                      {qty && (
                        <span className="ml-2 text-sm text-zinc-500 dark:text-zinc-400">
                          {qty}
                        </span>
                      )}
                    </span>
                    {entry.mealCount > 1 && !checked && (
                      <span
                        className="ml-auto rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400 print:hidden"
                        title={entry.recipes.join(", ")}
                      >
                        {entry.mealCount} meals
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
