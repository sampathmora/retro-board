import { Suspense } from "react";
import { RetroApp } from "@/components/retro-app";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-[var(--muted)]">
          Loading retro board…
        </div>
      }
    >
      <RetroApp />
    </Suspense>
  );
}
