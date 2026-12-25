"use client";

import { ErrorPanel } from "@/components/ui/ErrorPanel";

/** Error boundary of the authenticated pages: the menu and the footer stay displayed. */
export default function AppError({ retry }: { retry: () => void }) {
  return <ErrorPanel onRetry={retry} />;
}
