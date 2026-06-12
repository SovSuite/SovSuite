import { Button } from "@/components/ui/button";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useNavigate } from "@tanstack/react-router";
import { Fingerprint, Hexagon } from "lucide-react";
import { useEffect } from "react";

export function LoginPage() {
  const { loginStatus, login, isAuthenticated } = useInternetIdentity();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      (navigate as (opts: { to: string; replace?: boolean }) => void)({
        to: "/dashboard",
        replace: true,
      });
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-white px-4 overflow-hidden">
      {/* Soft radial gradient blob background */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 30% 40%, rgba(59,130,246,0.05) 0%, transparent 60%), radial-gradient(circle at 70% 60%, rgba(6,182,212,0.04) 0%, transparent 55%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md space-y-8 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-8 shadow-sm">
        <button
          type="button"
          data-ocid="login.back_button"
          onClick={() =>
            (navigate as (opts: { to: string }) => void)({ to: "/" })
          }
          className="absolute top-4 left-4 p-2 hover:bg-[#F1F5F9] rounded-lg text-slate-400 hover:text-slate-600 text-xs flex items-center gap-1 font-semibold transition-colors"
        >
          ← Back
        </button>
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#2563EB]">
            <Hexagon className="h-7 w-7 text-white" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Sign in to your workspace
          </h1>
          <p className="text-[#475569]">
            SovereignSuite uses Internet Identity for passwordless, biometric
            sign-in — no email or password needed.
          </p>
        </div>

        <Button
          data-ocid="login.submit_button"
          onClick={() => login()}
          disabled={loginStatus === "logging-in"}
          className="w-full gap-2 bg-[#2563EB] text-white hover:bg-[#1D4ED8] hover:shadow-[0_4px_14px_rgba(37,99,235,0.35)] transition-all duration-200"
          size="lg"
        >
          <Fingerprint className="h-4 w-4" />
          {loginStatus === "logging-in"
            ? "Authenticating…"
            : "Continue with Internet Identity"}
        </Button>

        <p className="text-center text-xs text-[#475569]">
          By signing in, you agree to the platform terms and confirm your
          organization&apos;s compliance profile.
        </p>
        <a
          href="https://identity.ic0.app"
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center text-xs text-[#2563EB] hover:underline"
        >
          New here? What is Internet Identity?
        </a>
      </div>
    </div>
  );
}
