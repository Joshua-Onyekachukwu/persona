'use client';

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-8">
      <h1 className="text-heading-5">This page did not load</h1>
      <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-2 max-w-[560px]">
        The data request failed. Try again. If it keeps failing, check `/api/health` or open the project page.
      </p>
      <button type="button" onClick={reset} className="btn btn-primary btn-md dark:hover:btn-white mt-5">
        <span>Try again</span>
      </button>
    </div>
  );
}
