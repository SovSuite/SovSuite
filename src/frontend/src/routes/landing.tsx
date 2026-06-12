import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle,
  Database,
  FileText,
  Fingerprint,
  FolderOpen,
  Hexagon,
  Info,
  Lock,
  MessageSquare,
  X,
} from "lucide-react";
import { useState } from "react";
export function LandingPage() {
  const navigate = useNavigate();
  const [toast, setToast] = useState<string | null>(null);
  const goToLogin = () => navigate({ to: "/login" });
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };
  return (
    <div className="min-h-screen bg-white text-[#0F172A] flex flex-col font-sans">
      {/* Toast */}
      {toast && (
        <div
          data-ocid="landing.toast"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-5 py-4 rounded-xl shadow-2xl bg-blue-50 border border-blue-200 text-blue-800"
        >
          <Info className="w-5 h-5 text-blue-600 shrink-0" />
          <span className="font-semibold text-sm">{toast}</span>
        </div>
      )}
      {/* Navbar */}
      <nav className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <a
            href="/landing"
            className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900"
          >
            <span className="flex items-center justify-center h-7 w-7 rounded-lg bg-[#2563EB]">
              <Hexagon className="h-4 w-4 text-white" />
            </span>
            Sovereign<span className="text-blue-600">Suite</span>
          </a>
          <div className="hidden md:flex items-center gap-8">
            <a
              href="#benefits"
              className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors"
            >
              Benefits
            </a>
            <a
              href="#matrix"
              className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors"
            >
              Security Matrix
            </a>
            <a
              href="#features"
              className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors"
            >
              Products
            </a>
            <a
              href="#pricing"
              className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors"
            >
              Pricing
            </a>
            <button
              data-ocid="landing.nav_signin_button"
              type="button"
              onClick={goToLogin}
              className="text-slate-900 hover:text-blue-600 text-sm font-semibold transition-colors"
            >
              Sign in
            </button>
            <a
              data-ocid="landing.nav_demo_button"
              href="mailto:sabdullahi21@icloud.com?subject=SovereignSuite%20Demo%20Request"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-md hover:shadow-blue-500/20 transition-all"
            >
              Book a demo
            </a>
          </div>
        </div>
      </nav>
      {/* Hero */}
      <header className="relative overflow-hidden bg-gradient-to-b from-blue-50/40 via-white to-white py-16 lg:py-24 border-b border-slate-100">
        <div className="max-w-2xl mx-auto px-6 text-center space-y-6">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-tight">
            Secure, sovereign workspaces for regulated industries
          </h1>
          <p className="text-lg text-slate-600 max-w-xl mx-auto">
            A dedicated, isolated workspace for your team&apos;s chat, files,
            and documents — built on the Internet Computer with zero-knowledge
            encryption.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              data-ocid="landing.hero_signin_button"
              type="button"
              onClick={goToLogin}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-4 rounded-xl shadow-xl hover:shadow-blue-500/30 transition-all flex items-center justify-center gap-2 group text-base"
            >
              Sign in
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <a
              data-ocid="landing.hero_demo_button"
              href="mailto:sabdullahi21@icloud.com?subject=SovereignSuite%20Demo%20Request"
              className="border border-slate-200 hover:border-slate-400 bg-white text-slate-700 font-semibold px-8 py-4 rounded-xl transition-all flex items-center justify-center text-base"
            >
              Book a demo
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-blue-100">
              HIPAA-ready
            </span>
            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-blue-100">
              ABA compliant
            </span>
            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-blue-100">
              High-security tier
            </span>
          </div>
        </div>
      </header>
      {/* Benefits */}
      <section id="benefits" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            The Benefits of{" "}
            <span className="text-blue-600">True Sovereignty</span>
          </h2>
          <p className="text-slate-600">
            Why regulated professional teams are moving their operations away
            from centralized, surveillance-backed Web2 providers.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          {[
            {
              icon: <Fingerprint className="w-6 h-6" />,
              title: "Anti-Phishing Security",
              desc: "By utilizing the W3C WebAuthn standard via Internet Identity, we eliminate passwords entirely. There is no credential table for hackers to phish or leak.",
            },
            {
              icon: <Lock className="w-6 h-6" />,
              title: "Zero-Knowledge Guard",
              desc: "All messages, files, and documents are encrypted using on-chain VetKeys. Your files are mathematically invisible to public AI scrapers and hosting operators.",
            },
            {
              icon: <Database className="w-6 h-6" />,
              title: "Isolated Infrastructure",
              desc: "Every company gets its own independent database canister. There is no shared storage, completely preventing cross-tenant security vulnerabilities.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-slate-50 border border-slate-200 p-8 rounded-2xl space-y-4"
            >
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                {item.icon}
              </div>
              <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
        {/* Comparison Table */}
        <div
          id="matrix"
          className="border border-slate-200 rounded-2xl bg-slate-50 overflow-hidden shadow-xl"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white border-b border-slate-800">
                  <th className="p-5 font-bold text-sm sm:text-base">
                    Operational Risks &amp; Audit Markers
                  </th>
                  <th className="p-5 font-bold text-sm sm:text-base text-slate-400">
                    Google Workspace / Microsoft 365
                  </th>
                  <th className="p-5 font-bold text-sm sm:text-base text-green-400">
                    SovereignSuite (ICP)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm text-slate-700">
                {[
                  [
                    "Data Privacy Boundaries",
                    "Contracts mined to train public AI models",
                    "Zero-Knowledge end-to-end encryption",
                  ],
                  [
                    "Server Structure",
                    "Giant shared databases vulnerable to hacks",
                    "Isolated canister server per company",
                  ],
                  [
                    "Login & Credentials",
                    "Phishable passwords & MFA vulnerabilities",
                    "Passwordless biometric security key entry",
                  ],
                ].map(([label, bad, good]) => (
                  <tr
                    key={label}
                    className="hover:bg-slate-100/50 transition-colors"
                  >
                    <td className="p-5 font-bold">{label}</td>
                    <td className="p-5 text-slate-500 font-medium">
                      <span className="flex items-center gap-2">
                        <X className="w-4 h-4 shrink-0" />
                        {bad}
                      </span>
                    </td>
                    <td className="p-5 text-green-700 font-bold">
                      <span className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 shrink-0" />
                        {good}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      {/* Products */}
      <section
        id="features"
        className="bg-slate-50 border-t border-b border-slate-100 py-20"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-2">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Fully Integrated Corporate Modules
            </h2>
            <p className="text-slate-600">
              All your daily productivity tools re-engineered for absolute data
              safety.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <MessageSquare className="w-6 h-6" />,
                title: "Sovereign Chat",
                desc: "Slack-style team channels, direct chats, and on-chain WebRTC video calling that bypasses corporate surveillance completely.",
              },
              {
                icon: <FileText className="w-6 h-6" />,
                title: "Sovereign Docs",
                desc: "Collaborate simultaneously on documents, agreements, and internal wikis under strict zero-knowledge document isolation.",
              },
              {
                icon: <FolderOpen className="w-6 h-6" />,
                title: "Sovereign Drive",
                desc: "An immutable cloud drive to drop PDFs, spreadsheets, and diagnostic maps straight onto cheap distributed blob storage.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white border border-slate-200 p-8 rounded-2xl hover:shadow-lg transition-all duration-300 space-y-4"
              >
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  {item.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* Pricing */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Simple, Predictable B2B Pricing
          </h2>
          <p className="text-slate-600">
            No hidden cloud execution margins. No scaling database penalties.
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Pro Plan */}
          <div className="bg-white border-2 border-blue-600 rounded-2xl p-8 relative flex flex-col justify-between shadow-xl">
            <div className="absolute top-4 right-4 bg-blue-600 text-white font-bold text-[10px] uppercase px-2.5 py-1 rounded-full tracking-wider">
              Most Popular
            </div>
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  The Pro Plan
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Perfect for secure professional firms and remote operations.
                </p>
              </div>
              <div className="text-4xl font-black text-slate-900">
                $12{" "}
                <span className="text-sm font-normal text-slate-500">
                  / user / month
                </span>
              </div>
              <div className="border-t border-slate-100" />
              <ul className="space-y-3 text-xs text-slate-700">
                {[
                  "Independent Dedicated Workspace Canister",
                  "Sovereign Chat, Docs, and Video calling",
                  "Custom Domain Mapping",
                  "Native secure Web2 email routing protocols",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5">
                    <Check className="text-green-500 w-4 h-4 shrink-0" />
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
            <a
              data-ocid="landing.pro_plan_button"
              href="mailto:sabdullahi21@icloud.com?subject=SovereignSuite%20Demo%20Request"
              className="w-full mt-8 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg transition-colors text-sm text-center block"
            >
              Book a Demo
            </a>
          </div>
          {/* White-Glove */}
          <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  White-Glove Setup
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Tailored for teams needing complete historical data migration
                  assistance.
                </p>
              </div>
              <div className="text-4xl font-black text-slate-900">
                $500{" "}
                <span className="text-sm font-normal text-slate-500">
                  / one-time fee
                </span>
              </div>
              <div className="border-t border-slate-100" />
              <ul className="space-y-3 text-xs text-slate-700">
                {[
                  "Everything included in the Pro Plan",
                  "Assigned Technical Onboarding Engineer",
                  "Manual secure extraction of legacy Web2 cloud blocks",
                  "Live biometric key registration for team",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5">
                    <Check className="text-green-500 w-4 h-4 shrink-0" />
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
            <button
              data-ocid="landing.inquire_button"
              type="button"
              onClick={() =>
                showToast("Contact our sales team at sabdullahi21@icloud.com")
              }
              className="w-full mt-8 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-3 rounded-xl transition-colors text-sm"
            >
              Inquire Now
            </button>
          </div>
        </div>
      </section>
      {/* Footer CTA */}
      <footer className="border-t border-slate-100 py-20 text-center bg-slate-50">
        <div className="max-w-4xl mx-auto px-6 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
            Take Back Control of Your Corporate Data Today.
          </h2>
          <p className="text-slate-500 text-base sm:text-lg max-w-xl mx-auto">
            Join the shift toward a truly private, secure, and independent
            corporate internet workflow.
          </p>
          <div className="pt-4">
            <button
              data-ocid="landing.footer_cta_button"
              type="button"
              onClick={goToLogin}
              className="inline-flex bg-blue-600 hover:bg-blue-700 text-white font-bold text-base px-8 py-4 rounded-xl shadow-xl hover:shadow-blue-500/30 transition-all items-center gap-2 group"
            >
              Sign in
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          <p className="text-xs text-slate-400 pt-4">
            © {new Date().getFullYear()}.{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent("sovereignsuite.sovsuite.com")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-600 transition-colors"
            >
              Built with love using caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
