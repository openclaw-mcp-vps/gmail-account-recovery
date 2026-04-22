"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PaywallClaimForm() {
  const [email, setEmail] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionActive, setSessionActive] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      try {
        const response = await fetch("/api/paywall/session", { cache: "no-store" });
        const payload = (await response.json()) as { active?: boolean; email?: string };

        if (!cancelled && payload.active) {
          setSessionActive(true);
          if (payload.email) {
            setEmail(payload.email);
          }
        }
      } catch {
        // Session check failure should not block page rendering.
      }
    }

    void loadSession();

    return () => {
      cancelled = true;
    };
  }, []);

  async function claimAccess(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setClaiming(true);
    setError(null);

    try {
      const response = await fetch("/api/paywall/claim", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok || !payload.ok) {
        throw new Error(
          payload.error ??
            "Could not unlock access yet. Confirm payment email and try again.",
        );
      }

      setSessionActive(true);
      router.push("/dashboard");
      router.refresh();
    } catch (claimError) {
      setError(
        claimError instanceof Error
          ? claimError.message
          : "Unexpected unlock error",
      );
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#30363d] bg-[#11161d]/80 p-6 backdrop-blur">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 text-[#58a6ff]" />
        <div>
          <h3 className="text-base font-semibold text-[#f0f6fc]">Unlock Your Dashboard</h3>
          <p className="mt-1 text-sm text-[#8b949e]">
            After Stripe checkout, enter the same billing email to activate secure
            dashboard cookies instantly.
          </p>
        </div>
      </div>

      <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={claimAccess}>
        <Input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="it-manager@company.com"
          required
          className="sm:flex-1"
        />
        <Button type="submit" disabled={claiming} className="sm:w-auto">
          {claiming ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              Unlock Access
            </>
          )}
        </Button>
      </form>

      {error && <p className="mt-3 text-sm text-[#f85149]">{error}</p>}

      {sessionActive && (
        <a
          href="/dashboard"
          className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#58a6ff] hover:underline"
        >
          Open Dashboard
          <ArrowRight className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}
