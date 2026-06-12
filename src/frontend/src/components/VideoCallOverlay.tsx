import { createActor } from "@/backend";
import { Button } from "@/components/ui/button";
import { useActor } from "@caffeineai/core-infrastructure";
import { Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface VideoCallOverlayProps {
  sessionId: string;
  onEnd: () => void;
  isGuest?: boolean;
  guestName?: string;
}

interface SdpPayload {
  type: RTCSdpType;
  sdp: string;
}

export default function VideoCallOverlay({
  sessionId,
  onEnd,
  isGuest = false,
  guestName,
}: VideoCallOverlayProps) {
  const { actor } = useActor(createActor);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sdpSentRef = useRef(false);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [callStatus, setCallStatus] = useState<
    "connecting" | "connected" | "ended"
  >("connecting");

  const actorCall = useCallback(
    async (method: string, ...args: unknown[]): Promise<unknown> => {
      if (!actor) return null;
      try {
        const fn = (
          actor as unknown as Record<
            string,
            (...a: unknown[]) => Promise<unknown>
          >
        )[method];
        const result = await fn(...args);
        if (result && typeof result === "object" && "ok" in result) {
          return (result as { ok: unknown }).ok;
        }
        return null;
      } catch {
        return null;
      }
    },
    [actor],
  );

  const handleEndCall = useCallback(async () => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      for (const t of localStreamRef.current.getTracks()) t.stop();
      localStreamRef.current = null;
    }
    if (!isGuest && actor && sessionId) {
      await actorCall("end_call", sessionId);
    }
    setCallStatus("ended");
    onEnd();
  }, [actor, sessionId, isGuest, onEnd, actorCall]);

  // Poll for SDP/ICE candidates
  const pollSession = useCallback(async () => {
    const session = (await actorCall("get_call_session", sessionId)) as {
      sdp_offer?: string;
      sdp_answer?: string;
      ice_candidates?: string[];
      status: string;
    } | null;

    if (!session || !pcRef.current) return;

    const pc = pcRef.current;

    if (session.status === "ended") {
      handleEndCall();
      return;
    }

    // If we're the guest / answerer and there's an offer we haven't handled
    if (
      isGuest &&
      session.sdp_offer &&
      !sdpSentRef.current &&
      pc.signalingState === "stable"
    ) {
      try {
        const offer: SdpPayload = JSON.parse(session.sdp_offer) as SdpPayload;
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await actorCall("submit_sdp_answer", sessionId, JSON.stringify(answer));
        sdpSentRef.current = true;
        setCallStatus("connected");
      } catch {
        /* ignore parse errors */
      }
    }

    // If we're the caller and there's an answer
    if (!isGuest && session.sdp_answer && pc.remoteDescription === null) {
      try {
        const answer: SdpPayload = JSON.parse(session.sdp_answer) as SdpPayload;
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        setCallStatus("connected");
      } catch {
        /* ignore */
      }
    }

    // Process ICE candidates
    if (session.ice_candidates) {
      for (const cand of session.ice_candidates) {
        try {
          const candidate = JSON.parse(cand) as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          }
        } catch {
          /* ignore */
        }
      }
    }
  }, [sessionId, isGuest, actorCall, handleEndCall]);

  useEffect(() => {
    let mounted = true;

    const startCall = async () => {
      // Get local media
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (!mounted) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch {
        // Camera/mic permission denied — proceed without media
      }

      // Create peer connection
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });
      pcRef.current = pc;

      // Add local tracks
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      // Remote stream
      pc.ontrack = (evt) => {
        if (remoteVideoRef.current && evt.streams[0]) {
          remoteVideoRef.current.srcObject = evt.streams[0];
        }
      };

      // ICE candidate relay
      pc.onicecandidate = async (evt) => {
        if (evt.candidate) {
          await actorCall(
            "add_ice_candidate",
            sessionId,
            JSON.stringify(evt.candidate),
          );
        }
      };

      // If not guest, create offer
      if (!isGuest) {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await actorCall("submit_sdp_offer", sessionId, JSON.stringify(offer));
          sdpSentRef.current = true;
        } catch {
          /* ignore */
        }
      }

      // Start polling
      pollingRef.current = setInterval(pollSession, 2000);
    };

    startCall();

    return () => {
      mounted = false;
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (localStreamRef.current)
        for (const t of localStreamRef.current.getTracks()) t.stop();
      if (pcRef.current) pcRef.current.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, isGuest, actorCall, pollSession]);

  const toggleMute = () => {
    if (localStreamRef.current) {
      for (const t of localStreamRef.current.getAudioTracks()) {
        t.enabled = isMuted;
      }
      setIsMuted(!isMuted);
    }
  };

  const toggleCamera = () => {
    if (localStreamRef.current) {
      for (const t of localStreamRef.current.getVideoTracks()) {
        t.enabled = isCameraOff;
      }
      setIsCameraOff(!isCameraOff);
    }
  };

  return (
    <div
      data-ocid="call.overlay"
      className="fixed bottom-6 right-6 z-50 flex flex-col overflow-hidden rounded-2xl shadow-2xl border border-[#E2E8F0] bg-[#0F172A]"
      style={{ width: 320, minHeight: 240 }}
    >
      {/* Status bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#0F172A] border-b border-white/10">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              callStatus === "connected"
                ? "bg-green-400"
                : "bg-yellow-400 animate-pulse"
            }`}
          />
          <span className="text-xs text-white/70 font-medium">
            {callStatus === "connected" ? "Connected" : "Connecting..."}
          </span>
        </div>
        {isGuest && guestName && (
          <span className="text-xs text-white/50">{guestName}</span>
        )}
      </div>

      {/* Video grid */}
      <div className="relative flex-1 bg-[#1E293B]" style={{ height: 160 }}>
        {/* Remote video (full size) */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          data-ocid="call.remote_video"
        >
          <track kind="captions" />
        </video>
        <div className="absolute inset-0 flex items-center justify-center">
          {callStatus === "connecting" && (
            <div className="text-white/40 text-xs">
              Waiting for other participant...
            </div>
          )}
        </div>
        {/* Local video (PiP, bottom-right) */}
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-2 right-2 w-20 h-16 object-cover rounded-lg border-2 border-white/20 bg-[#0F172A]"
          data-ocid="call.local_video"
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 px-4 py-3 bg-[#0F172A]">
        <Button
          type="button"
          size="icon"
          data-ocid="call.mute_button"
          onClick={toggleMute}
          className={`h-9 w-9 rounded-full transition-colors ${
            isMuted
              ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
              : "bg-white/10 text-white hover:bg-white/20"
          }`}
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </Button>
        <Button
          type="button"
          size="icon"
          data-ocid="call.camera_button"
          onClick={toggleCamera}
          className={`h-9 w-9 rounded-full transition-colors ${
            isCameraOff
              ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
              : "bg-white/10 text-white hover:bg-white/20"
          }`}
          aria-label={isCameraOff ? "Camera on" : "Camera off"}
        >
          {isCameraOff ? (
            <VideoOff className="h-4 w-4" />
          ) : (
            <Video className="h-4 w-4" />
          )}
        </Button>
        <Button
          type="button"
          size="icon"
          data-ocid="call.end_button"
          onClick={handleEndCall}
          className="h-9 w-9 rounded-full bg-red-500 hover:bg-red-600 text-white"
          aria-label="End call"
        >
          <PhoneOff className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
