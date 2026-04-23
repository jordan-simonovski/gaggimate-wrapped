"use client";

import dynamic from "next/dynamic";

/**
 * Client-only: Base UI Select (Portal), LAN pull, and file UI are sensitive to SSR/hydration
 * mismatches. Metadata stays in `layout.tsx`.
 */
const HomeClient = dynamic(
  () => import("@/components/HomeClient").then((m) => ({ default: m.HomeClient })),
  {
    ssr: false,
    loading: () => (
      <div className="relative z-10 mx-auto flex min-h-[50vh] w-full max-w-2xl items-center justify-center px-4 text-sm text-muted-foreground">
        Loading…
      </div>
    ),
  },
);

export default function Home() {
  return <HomeClient />;
}
