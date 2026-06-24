import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 text-center font-sans">
      <span className="mb-6 inline-flex items-center rounded-full border border-black/10 px-3 py-1 text-xs font-medium tracking-wide text-black/60 uppercase dark:border-white/15 dark:text-white/60">
        v0 · early access
      </span>
      <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">Appitte</h1>
      <p className="mt-4 max-w-xl text-lg text-black/70 sm:text-xl dark:text-white/70">
        Turn the ingredients you already have into meals you&apos;ll actually
        cook.
      </p>
      <Link
        href="/planner"
        className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-emerald-600 px-6 text-base font-medium text-white transition-colors hover:bg-emerald-700"
      >
        Plan your week →
      </Link>
    </main>
  );
}
