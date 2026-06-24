import type { Metadata } from "next";
import Link from "next/link";

import FavoritesList from "@/components/FavoritesList";

export const metadata: Metadata = {
  title: "Favorites — Appitte",
  description: "The recipes you've saved to cook again.",
};

export default function FavoritesPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10 font-sans">
      <Link
        href="/"
        className="text-sm font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
      >
        ← Back to matches
      </Link>

      <header className="mt-6 mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Your favorites
        </h1>
        <p className="mt-2 text-black/60 dark:text-white/60">
          Recipes you&apos;ve saved, kept on this device.
        </p>
      </header>

      <FavoritesList />
    </main>
  );
}
