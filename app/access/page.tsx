import { Suspense } from "react";

import { AccessUnlockForm } from "@/components/AccessUnlockForm";

export default function AccessPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl items-center px-4 py-16 sm:px-6">
      <Suspense
        fallback={
          <div className="w-full rounded-xl border border-slate-800 bg-[#111827]/75 p-6 text-slate-300">
            Loading secure access form...
          </div>
        }
      >
        <AccessUnlockForm />
      </Suspense>
    </main>
  );
}
