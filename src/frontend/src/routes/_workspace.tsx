import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { Toaster } from "@/components/ui/sonner";
import { useCurrentUser, useSignIn } from "@/hooks/useAdminQueries";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useEffect, useRef } from "react";

export function WorkspaceLayout() {
  const { identity, clear, loginStatus, isAuthenticated } =
    useInternetIdentity();
  const principal = identity?.getPrincipal().toText() ?? "";
  const navigate = useNavigate();

  const { isLoading: signInLoading, error: signInError } = useSignIn();
  const { isLoading: userLoading } = useCurrentUser();

  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      // Clear any pending redirect — user is authenticated
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
      return;
    }
    if (loginStatus !== "initializing" && !isAuthenticated) {
      // Grace period: wait 1.5s before redirecting in case the delegation
      // is still being restored after a mobile passkey redirect
      redirectTimerRef.current = setTimeout(() => {
        navigate({ to: "/", replace: true });
      }, 1500);
    }
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, [loginStatus, isAuthenticated, navigate]);

  const isLoading = signInLoading || userLoading;

  if (loginStatus === "initializing" || isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-white">
        <p className="text-sm text-[#475569]">Loading…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const isRestricted =
    signInError instanceof Error && signInError.message === "access_restricted";

  if (isRestricted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-sm text-center space-y-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2563EB]/10 mx-auto">
            <Lock className="h-7 w-7 text-[#2563EB]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              Access restricted
            </h1>
            <p className="text-[#475569]">
              Your account is not yet approved. Contact your administrator for
              an invite.
            </p>
          </div>
          <button
            data-ocid="workspace.sign_out_button"
            type="button"
            onClick={clear}
            className="inline-flex items-center justify-center rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-white">
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, rgba(59,130,246,0.05) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(59,130,246,0.04) 0%, transparent 50%)",
        }}
      />
      <Sidebar />
      <div className="relative z-10 flex flex-1 flex-col min-w-0">
        <TopBar onLogout={clear} principal={principal} />
        <main className="flex-1 overflow-auto bg-[#F8FAFC] p-6">
          <Outlet />
        </main>
        <footer className="border-t border-[#E2E8F0] bg-white px-6 py-3 text-center">
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[#475569] hover:text-[#0F172A] transition-colors"
          >
            © {new Date().getFullYear()}. Built with love using caffeine.ai
          </a>
        </footer>
        <Toaster position="bottom-right" richColors />
      </div>
    </div>
  );
}
