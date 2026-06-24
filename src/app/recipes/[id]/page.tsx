import Link from "next/link";
import { notFound } from "next/navigation";

import FavoriteButton from "@/components/FavoriteButton";
import { getAllRecipes, getRecipeById } from "@/lib/recipes";

export function generateStaticParams() {
  return getAllRecipes().map((recipe) => ({ id: recipe.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recipe = getRecipeById(id);
  return {
    title: recipe ? `${recipe.title} — Appitte` : "Recipe — Appitte",
    description: recipe?.description,
  };
}

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recipe = getRecipeById(id);
  if (!recipe) notFound();

  const totalMinutes = recipe.prepTimeMinutes + recipe.cookTimeMinutes;

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10 font-sans">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-sm font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
        >
          ← Back to matches
        </Link>
        <Link
          href="/favorites"
          className="text-sm font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
        >
          ♥ Favorites
        </Link>
      </div>

      <header className="mt-6">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {recipe.title}
          </h1>
          <FavoriteButton recipeId={recipe.id} className="mt-1 shrink-0" />
        </div>
        <p className="mt-2 text-black/60 dark:text-white/60">
          {recipe.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-black/60 dark:text-white/60">
          <span>
            <strong className="text-black/80 dark:text-white/80">
              {totalMinutes} min
            </strong>{" "}
            total ({recipe.prepTimeMinutes} prep · {recipe.cookTimeMinutes}{" "}
            cook)
          </span>
          <span>
            Serves{" "}
            <strong className="text-black/80 dark:text-white/80">
              {recipe.servings}
            </strong>
          </span>
        </div>
        {recipe.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {recipe.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-black/5 px-3 py-1 text-xs font-medium text-black/60 dark:bg-white/10 dark:text-white/60"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}
      </header>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Ingredients</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {recipe.ingredients.map((ingredient, i) => (
            <li
              key={`${ingredient.name}-${i}`}
              className="flex items-center gap-3 text-black/80 dark:text-white/80"
            >
              <span
                aria-hidden
                className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"
              />
              {ingredient.display ?? ingredient.name}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Steps</h2>
        <ol className="mt-3 flex flex-col gap-4">
          {recipe.steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                {i + 1}
              </span>
              <p className="pt-0.5 text-black/80 dark:text-white/80">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
