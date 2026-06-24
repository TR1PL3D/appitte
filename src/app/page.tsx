import Link from "next/link";

import PantryMatcher from "@/components/PantryMatcher";
import { RECIPES } from "@/data/recipes";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <nav className="flex items-center justify-between px-6 py-4 font-sans">
        <span className="text-lg font-bold tracking-tight">Appitte</span>
        <Link
          href="/planner"
          className="text-sm font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
        >
          Plan your week →
        </Link>
      </nav>
      <PantryMatcher recipes={RECIPES} />
    </main>
  );
}
