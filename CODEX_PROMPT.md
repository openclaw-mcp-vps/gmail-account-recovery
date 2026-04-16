# Build Task: gmail-account-recovery

Build a complete, production-ready Next.js 15 App Router application.

PROJECT: gmail-account-recovery
HEADLINE: Automated Gmail account recovery for locked users
WHAT: None
WHY: None
WHO PAYS: None
NICHE: business-tools
PRICE: $$29/mo

ARCHITECTURE SPEC:
A Next.js web app that automates Gmail account recovery by guiding users through Google's recovery process with step-by-step instructions, form pre-filling, and progress tracking. The tool provides recovery templates, backup verification methods, and success rate analytics to help users regain access to locked Gmail accounts.

PLANNED FILES:
- app/page.tsx
- app/dashboard/page.tsx
- app/recovery/page.tsx
- app/api/auth/route.ts
- app/api/webhooks/lemonsqueezy/route.ts
- components/RecoveryWizard.tsx
- components/ProgressTracker.tsx
- components/RecoveryTemplates.tsx
- lib/recovery-steps.ts
- lib/lemonsqueezy.ts
- lib/auth.ts

DEPENDENCIES: next, tailwindcss, next-auth, @lemonsqueezy/lemonsqueezy.js, framer-motion, react-hook-form, zod, prisma, @prisma/client, lucide-react

REQUIREMENTS:
- Next.js 15 with App Router (app/ directory)
- TypeScript
- Tailwind CSS v4
- shadcn/ui components (npx shadcn@latest init, then add needed components)
- Dark theme ONLY — background #0d1117, no light mode
- Lemon Squeezy checkout overlay for payments
- Landing page that converts: hero, problem, solution, pricing, FAQ
- The actual tool/feature behind a paywall (cookie-based access after purchase)
- Mobile responsive
- SEO meta tags, Open Graph tags
- /api/health endpoint that returns {"status":"ok"}

ENVIRONMENT VARIABLES (create .env.example):
- NEXT_PUBLIC_LEMON_SQUEEZY_STORE_ID
- NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID
- LEMON_SQUEEZY_WEBHOOK_SECRET

After creating all files:
1. Run: npm install
2. Run: npm run build
3. Fix any build errors
4. Verify the build succeeds with exit code 0

Do NOT use placeholder text. Write real, helpful content for the landing page
and the tool itself. The tool should actually work and provide value.


PREVIOUS ATTEMPT FAILED WITH:
Codex exited 1: Reading additional input from stdin...
OpenAI Codex v0.121.0 (research preview)
--------
workdir: /tmp/openclaw-builds/gmail-account-recovery
model: gpt-5.3-codex
provider: openai
approval: never
sandbox: danger-full-access
reasoning effort: none
reasoning summaries: none
session id: 019d94ef-c79b-70a2-b4c4-43aea6109a6b
--------
user
# Build Task: gmail-account-recovery

Build a complete, production-ready Next.js 15 App Router application.

PROJECT: gmail-account-recovery
HEADLINE: Automated Gma
Please fix the above errors and regenerate.