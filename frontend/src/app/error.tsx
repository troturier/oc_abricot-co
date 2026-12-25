"use client";

import { ErrorPanel } from "@/components/ui/ErrorPanel";
import { Logo } from "@/components/ui/Logo";

/**
 * Error boundary of the errors thrown by the layouts: an `error.tsx` does not catch the
 * errors of its sibling layout, so `(app)/error.tsx` misses a backend failure in `(app)/layout.tsx`.
 */
export default function RootError({ retry }: { retry: () => void }) {
  return (
    <main
      id="main-content"
      className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-20"
    >
      <Logo className="w-[200px] text-brand" />
      <ErrorPanel onRetry={retry} />
    </main>
  );
}
