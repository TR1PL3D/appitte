/**
 * GET /api/recipes
 *   ?id=<slug>            -> single recipe with ingredients (404 if unknown)
 *   ?have=onion,garlic    -> recipes ranked by ingredient match
 *   ?minRatio=0.5         -> (with `have`) only matches at/above this ratio
 *   (no params)           -> all recipes
 *
 * Thin HTTP wrapper over the recipe query layer. When the storage backend
 * changes, only `src/lib/recipes` changes — this route stays the same.
 */
import { NextResponse } from "next/server";
import {
  getAllRecipes,
  getRecipeById,
  searchByIngredients,
} from "@/lib/recipes";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const id = searchParams.get("id");
  if (id) {
    const recipe = getRecipeById(id);
    if (!recipe) {
      return NextResponse.json(
        { error: `Recipe not found: ${id}` },
        { status: 404 },
      );
    }
    return NextResponse.json({ recipe });
  }

  const have = searchParams.get("have");
  if (have) {
    const ingredients = have
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const minRatio = Number(searchParams.get("minRatio") ?? "0") || 0;
    const matches = searchByIngredients(ingredients, minRatio);
    return NextResponse.json({
      have: ingredients,
      count: matches.length,
      matches,
    });
  }

  const recipes = getAllRecipes();
  return NextResponse.json({ count: recipes.length, recipes });
}
