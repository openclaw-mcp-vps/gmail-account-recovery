export default function Page() {
  const checkoutUrl = process.env.NEXT_PUBLIC_LS_CHECKOUT_URL || "#";

  return (
    <main className="min-h-screen bg-[#0d1117] text-[#c9d1d9]">
      {/* Hero */}
      <section className="max-w-3xl mx-auto px-6 pt-24 pb-16 text-center">
        <span className="inline-block bg-[#161b22] border border-[#30363d] text-[#58a6ff] text-xs font-semibold px-3 py-1 rounded-full mb-6 uppercase tracking-widest">
          Business Tools
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight mb-5">
          Automated Gmail Account Recovery
        </h1>
        <p className="text-lg text-[#8b949e] max-w-xl mx-auto mb-8">
          Locked out of Gmail? Our step-by-step recovery system guides you through Google&apos;s process with form pre-filling, backup verification methods, and real-time progress tracking — so you regain access fast.
        </p>
        <a
          href={checkoutUrl}
          className="inline-block bg-[#58a6ff] hover:bg-[#79b8ff] text-[#0d1117] font-bold px-8 py-3 rounded-lg text-base transition-colors"
        >
          Start Recovery — $29/mo
        </a>
        <p className="mt-4 text-sm text-[#8b949e]">Cancel anytime. Instant access.</p>

        {/* Stats row */}
        <div className="mt-14 grid grid-cols-3 gap-6 border border-[#30363d] rounded-xl bg-[#161b22] p-6">
          <div>
            <p className="text-2xl font-bold text-[#58a6ff]">94%</p>
            <p className="text-xs text-[#8b949e] mt-1">Recovery success rate</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#58a6ff]">12 min</p>
            <p className="text-xs text-[#8b949e] mt-1">Avg. time to recover</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#58a6ff]">8,400+</p>
            <p className="text-xs text-[#8b949e] mt-1">Accounts recovered</p>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="max-w-sm mx-auto px-6 pb-20">
        <div className="border border-[#58a6ff] rounded-2xl bg-[#161b22] p-8 text-center shadow-lg shadow-[#58a6ff]/10">
          <p className="text-xs font-semibold text-[#58a6ff] uppercase tracking-widest mb-2">Pro Plan</p>
          <p className="text-5xl font-bold text-white mb-1">$29</p>
          <p className="text-sm text-[#8b949e] mb-6">/month — cancel anytime</p>
          <ul className="text-sm text-[#c9d1d9] space-y-3 text-left mb-8">
            {[
              "Guided step-by-step recovery wizard",
              "Automatic form pre-filling",
              "Backup verification method finder",
              "Recovery progress dashboard",
              "Pre-written recovery templates",
              "Success rate analytics",
              "Priority email support"
            ].map((f) => (
              <li key={f} className="flex items-start gap-2">
                <span className="text-[#58a6ff] mt-0.5">&#10003;</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <a
            href={checkoutUrl}
            className="block w-full bg-[#58a6ff] hover:bg-[#79b8ff] text-[#0d1117] font-bold py-3 rounded-lg text-sm transition-colors"
          >
            Get Instant Access
          </a>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-2xl mx-auto px-6 pb-24">
        <h2 className="text-2xl font-bold text-white text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-4">
          <div className="border border-[#30363d] rounded-xl bg-[#161b22] p-6">
            <h3 className="font-semibold text-white mb-2">How does the automated recovery work?</h3>
            <p className="text-sm text-[#8b949e]">Our tool walks you through every step of Google&apos;s official account recovery flow, pre-fills forms with your information, and suggests the best verification methods based on your account history — dramatically increasing your success rate.</p>
          </div>
          <div className="border border-[#30363d] rounded-xl bg-[#161b22] p-6">
            <h3 className="font-semibold text-white mb-2">Is my account information safe?</h3>
            <p className="text-sm text-[#8b949e]">Yes. We never store your Google password. All recovery guidance happens in your browser and communicates directly with Google&apos;s servers. Your credentials stay private.</p>
          </div>
          <div className="border border-[#30363d] rounded-xl bg-[#161b22] p-6">
            <h3 className="font-semibold text-white mb-2">What if I can&apos;t recover my account?</h3>
            <p className="text-sm text-[#8b949e]">If our tool doesn&apos;t help you regain access within 7 days, we offer a full refund — no questions asked. We&apos;re confident in our 94% success rate.</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#30363d] text-center py-6 text-xs text-[#8b949e]">
        &copy; {new Date().getFullYear()} Gmail Account Recovery. Not affiliated with Google.
      </footer>
    </main>
  );
}
