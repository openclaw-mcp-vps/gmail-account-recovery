"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AccessUnlockForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPath = searchParams.get("next") ?? "/dashboard";

  async function unlockAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/access/grant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to unlock access.");
      }

      router.push(nextPath);
      router.refresh();
    } catch (unlockError) {
      setError((unlockError as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full border-slate-800 bg-[#111827]/75">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl text-slate-100">Unlock Your Dashboard</CardTitle>
        <p className="text-sm text-slate-300">
          After Stripe checkout completes, enter the same purchase email to enable your paid
          workspace.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={unlockAccess} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="purchase-email" className="text-slate-200">
              Purchase email
            </Label>
            <Input
              id="purchase-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="it.manager@company.com"
              className="border-slate-700 bg-slate-900/80 text-slate-100"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" /> : null}
            Unlock Paid Access
          </Button>
        </form>

        {error ? <p className="text-sm text-red-300">{error}</p> : null}

        <div className="space-y-2 text-sm text-slate-300">
          <p>Need to purchase first?</p>
          <div className="flex gap-2">
            <a
              href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
              className="text-sky-300 underline underline-offset-4"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Stripe checkout
            </a>
            <span className="text-slate-500">|</span>
            <Link href="/" className="text-sky-300 underline underline-offset-4">
              Back to landing page
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
