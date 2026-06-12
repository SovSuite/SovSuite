import { createActor } from "@/backend";
import VideoCallOverlay from "@/components/VideoCallOverlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { ShieldCheck, Video } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type CallState = "idle" | "joining" | "in-call" | "error";

export default function GuestCallPage() {
  const { tokenId } = useParams({ strict: false }) as { tokenId: string };
  const { actor, isFetching } = useActor(createActor);

  const [displayName, setDisplayName] = useState("");
  const [callState, setCallState] = useState<CallState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [callSessionId, setCallSessionId] = useState<string | null>(null);

  const validateToken = useMutation({
    mutationFn: async (token: string) => {
      const result = await (
        actor as unknown as Record<string, (a: string) => Promise<unknown>>
      ).validate_guest_token(token);
      if (result && typeof result === "object" && "err" in result) {
        throw new Error((result as { err: string }).err);
      }
      if (result && typeof result === "object" && "ok" in result) {
        return (result as { ok: { call_session_id: string } }).ok;
      }
      throw new Error("Invalid response");
    },
  });

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !tokenId) return;
    setCallState("joining");
    setErrorMsg("");
    try {
      const guestToken = await validateToken.mutateAsync(tokenId);
      setCallSessionId(guestToken.call_session_id);
      setCallState("in-call");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "This invite link is invalid or has expired.",
      );
      setCallState("error");
    }
  };

  const handleEndCall = () => {
    setCallState("idle");
    setCallSessionId(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#2563EB] shadow-lg mb-4">
            <ShieldCheck className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-display font-bold text-[#0F172A]">
            SovereignSuite
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Secure Enterprise Communication
          </p>
        </div>

        {/* Card */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
          {/* Blue accent bar */}
          <div className="h-1.5 bg-gradient-to-r from-[#2563EB] to-[#06B6D4]" />

          <div className="p-8">
            {callState === "error" ? (
              <div className="text-center" data-ocid="guest_call.error_state">
                <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">⚠️</span>
                </div>
                <h2 className="text-xl font-display font-semibold text-[#0F172A] mb-2">
                  Link Invalid
                </h2>
                <p className="text-sm text-[#475569] mb-6">{errorMsg}</p>
                <Button
                  type="button"
                  variant="outline"
                  className="border-[#E2E8F0] text-[#475569]"
                  onClick={() => setCallState("idle")}
                >
                  Try Again
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <Video className="h-5 w-5 text-[#2563EB]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-display font-semibold text-[#0F172A]">
                      You have been invited to a secure video call
                    </h2>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      End-to-end encrypted · No account required
                    </p>
                  </div>
                </div>

                <form onSubmit={handleJoin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="displayName"
                      className="text-sm font-medium text-[#0F172A]"
                    >
                      Your Display Name
                    </Label>
                    <Input
                      id="displayName"
                      data-ocid="guest_call.name_input"
                      placeholder="e.g. John Smith"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]"
                      disabled={callState === "joining"}
                      required
                    />
                  </div>

                  <Button
                    data-ocid="guest_call.join_button"
                    type="submit"
                    className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium py-2.5"
                    disabled={
                      !displayName.trim() ||
                      callState === "joining" ||
                      isFetching
                    }
                  >
                    {callState === "joining" ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Verifying invite...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Video className="h-4 w-4" />
                        Join Call
                      </span>
                    )}
                  </Button>
                </form>

                <div className="mt-6 flex items-center gap-2 text-xs text-[#94A3B8]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#06B6D4]" />
                  <span>
                    This call is protected by end-to-end encryption and ICP
                    authentication
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-[#94A3B8] mt-6">
          © {new Date().getFullYear()} SovereignSuite ·{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            className="hover:text-[#2563EB] transition-colors"
            target="_blank"
            rel="noopener noreferrer"
          >
            Built with caffeine.ai
          </a>
        </p>
      </div>

      {/* WebRTC call overlay when in-call */}
      {callState === "in-call" && callSessionId && (
        <VideoCallOverlay
          sessionId={callSessionId}
          onEnd={handleEndCall}
          isGuest
          guestName={displayName}
        />
      )}
    </div>
  );
}
