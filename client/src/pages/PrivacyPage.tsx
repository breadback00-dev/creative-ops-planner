export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-surface-0 py-16 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-12">
          <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-bold text-white text-lg tracking-tight">CreativeOps</span>
        </div>

        <h1 className="text-3xl font-bold text-white mb-2">Privacy Policy &amp; Beta Terms</h1>
        <p className="text-zinc-500 text-sm mb-10">Last updated: April 2026</p>

        <div className="space-y-10 text-zinc-300 text-sm leading-relaxed">

          <section>
            <h2 className="text-white font-semibold text-base mb-3">1. What CreativeOps does</h2>
            <p>
              CreativeOps is an AI-assisted project planning tool for creative agencies. You paste a client
              brief and receive a structured project plan — phases, tasks, questions, and a risk register —
              that you can edit, export, and track.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base mb-3">2. Data we collect</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Account information: email address, name, and job title provided during sign-up.</li>
              <li>Project data: brief text, plan content, tasks, questions, and risks you create.</li>
              <li>Usage data: page views, feature interactions, and error reports to help us improve the product.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base mb-3">3. How we process your brief with AI</h2>
            <p className="mb-3">
              When you generate a plan, the brief text and optional project metadata (deadline, budget,
              team size, deliverable type) are sent to <strong className="text-white">Anthropic</strong> to
              produce your plan.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-white">Your brief is not used to train Anthropic&apos;s models.</strong>{' '}
                We use the Anthropic API under their commercial terms, which include a data usage policy that
                prohibits using API inputs and outputs to train models without explicit consent.
              </li>
              <li>Brief content is transmitted over HTTPS and processed ephemerally — Anthropic does not store it beyond the request lifetime under their API terms.</li>
              <li>CreativeOps stores your generated plan in our database (Supabase / Postgres, hosted in the EU) so you can access it later.</li>
              <li>We do not share your brief or plan content with any third party other than Anthropic for the sole purpose of generating the plan.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base mb-3">4. Analytics &amp; error monitoring</h2>
            <p>
              We use <strong className="text-white">PostHog</strong> for product analytics (page views,
              feature usage) and <strong className="text-white">Sentry</strong> for error monitoring.
              Neither service receives your brief text or plan content. PostHog respects Do Not Track
              browser settings. You can opt out of analytics by contacting us.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base mb-3">5. Data storage &amp; security</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>All data is stored in Supabase (EU region) with row-level security enabled.</li>
              <li>Authentication is handled by Supabase Auth (JWTs, bcrypt-hashed passwords).</li>
              <li>All API traffic is encrypted in transit (TLS 1.2+).</li>
              <li>Access to your projects is scoped to your account — other users cannot read your data.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base mb-3">6. Beta terms</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>CreativeOps is in beta. Features may change or be removed without notice.</li>
              <li>We do not guarantee uptime, data retention, or fitness for a particular purpose during the beta period.</li>
              <li>By using CreativeOps you agree that you are using the product at your own risk and will not hold Art of Issues Ltd liable for any loss arising from its use.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base mb-3">7. Your rights</h2>
            <p>
              You may request deletion of your account and all associated data at any time by emailing{' '}
              <a href="mailto:hello@artofissues.com" className="text-brand-400 hover:text-brand-300 underline">
                hello@artofissues.com
              </a>. We will action deletion requests within 14 days.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base mb-3">8. Contact</h2>
            <p>
              Questions about this policy:{' '}
              <a href="mailto:hello@artofissues.com" className="text-brand-400 hover:text-brand-300 underline">
                hello@artofissues.com
              </a>
            </p>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-surface-3">
          <a href="/login" className="text-zinc-500 hover:text-white text-sm transition-colors">
            ← Back to CreativeOps
          </a>
        </div>
      </div>
    </div>
  );
}
