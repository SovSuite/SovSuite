import VideoCallOverlay from "@/components/VideoCallOverlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrgUsers } from "@/hooks/useAdminQueries";
import {
  useChannels,
  useCreateChannel,
  useCreateDM,
  useDMs,
  useDeleteMessage,
  useEditMessage,
  useGenerateGuestToken,
  useGetChannelMembers,
  useJoinChannel,
  useLeaveChannel,
  useMessages,
  useReactToMessage,
  useRemoveReaction,
  useSendMessage,
} from "@/hooks/useMessagingQueries";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  Edit2,
  Hash,
  LogIn,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Send,
  Smile,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const AVATAR_PALETTE = [
  { bg: "#E6F1FB", text: "#185FA5" },
  { bg: "#FBEAF0", text: "#993556" },
  { bg: "#EAF3DE", text: "#3B6D11" },
  { bg: "#FAEEDA", text: "#854F0B" },
  { bg: "#EEEDFE", text: "#534AB7" },
  { bg: "#E1F5EE", text: "#0F6E56" },
];

const REACTION_EMOJIS = ["👍", "❤️", "😂", "🎉", "🤔", "👏", "🔥", "😢"];

type ThreadKind = "channel" | "dm";

function principalText(value: any): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value.toText === "function") return value.toText();
  return String(value);
}

function truncatePrincipal(text: string): string {
  if (!text || text.length < 14) return text;
  return `${text.slice(0, 6)}…${text.slice(-4)}`;
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

function avatarColor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++)
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

function formatTimestamp(ns: any): string {
  const ms = Number(ns) / 1_000_000;
  if (!ms || Number.isNaN(ms)) return "";
  const diff = Date.now() - ms;
  const minute = 60_000;
  const hour = 3_600_000;
  const day = 86_400_000;
  if (diff < minute) return "just now";
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  return new Date(ms).toLocaleDateString();
}

function Avatar({ label, size = "md" }: { label: string; size?: "sm" | "md" }) {
  const { bg, text } = avatarColor(label || "?");
  const dimension = size === "sm" ? "h-6 w-6 text-[10px]" : "h-9 w-9 text-xs";
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-medium ${dimension}`}
      style={{ backgroundColor: bg, color: text }}
    >
      {getInitials(label || "?")}
    </div>
  );
}

export default function Messaging() {
  const { identity } = useInternetIdentity();
  const principal = identity ? identity.getPrincipal().toText() : "";
  const queryClient = useQueryClient();

  const { data: channels = [] } = useChannels();
  const { data: dms = [] } = useDMs();
  const { data: orgUsers = [] } = useOrgUsers();

  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [activeThreadKind, setActiveThreadKind] =
    useState<ThreadKind>("channel");
  const [messageInput, setMessageInput] = useState("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [emojiPickerFor, setEmojiPickerFor] = useState<string | null>(null);

  const [showNewChannelModal, setShowNewChannelModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelDesc, setNewChannelDesc] = useState("");
  const [newChannelIsPublic, setNewChannelIsPublic] = useState(true);

  const [showNewDMModal, setShowNewDMModal] = useState(false);
  const [dmSearch, setDmSearch] = useState("");
  const [manualPrincipal, setManualPrincipal] = useState("");

  const [showGuestTokenModal, setShowGuestTokenModal] = useState(false);
  const [guestToken, setGuestToken] = useState("");

  const [showMembersModal, setShowMembersModal] = useState(false);

  const [inCall, setInCall] = useState(false);
  const [callSessionId, setCallSessionId] = useState<string | null>(null);
  const [_callRecipient, setCallRecipient] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: activeMessages = [] } = useMessages(
    activeThreadId,
    activeThreadKind,
  );
  const { data: channelMembers = [] } = useGetChannelMembers(
    activeThreadKind === "channel" ? activeThreadId : null,
  );

  const sendMessage = useSendMessage();
  const editMessage = useEditMessage();
  const deleteMessage = useDeleteMessage();
  const reactToMessage = useReactToMessage();
  const removeReaction = useRemoveReaction();
  const createChannel = useCreateChannel();
  const createDM = useCreateDM();
  const generateGuestToken = useGenerateGuestToken();
  const joinChannel = useJoinChannel();
  const leaveChannel = useLeaveChannel();

  // Default to the first available channel once channels load.
  useEffect(() => {
    if (!activeThreadId && channels.length > 0) {
      setActiveThreadId(channels[0].id);
      setActiveThreadKind("channel");
    }
  }, [channels, activeThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const nameByPrincipal = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of orgUsers as any[]) {
      if (u.principal)
        map.set(u.principal, u.fullName || u.email || u.principal);
    }
    return map;
  }, [orgUsers]);

  const displayName = useCallback(
    (p: any) => {
      const text = principalText(p);
      return nameByPrincipal.get(text) ?? truncatePrincipal(text);
    },
    [nameByPrincipal],
  );

  const dmDisplayName = useCallback(
    (dm: any) => {
      const other = (dm.participants || []).find(
        (p: any) => principalText(p) !== principal,
      );
      return other ? displayName(other) : "Direct message";
    },
    [displayName, principal],
  );

  const activeChannel =
    activeThreadKind === "channel"
      ? channels.find((c: any) => c.id === activeThreadId)
      : null;
  const activeDM =
    activeThreadKind === "dm"
      ? dms.find((d: any) => d.id === activeThreadId)
      : null;
  const activeName = activeChannel
    ? activeChannel.name
    : activeDM
      ? dmDisplayName(activeDM)
      : "";

  const isMember = activeChannel
    ? (activeChannel.members || []).some(
        (p: any) => principalText(p) === principal,
      )
    : true;

  const dmCandidates = useMemo(() => {
    const q = dmSearch.trim().toLowerCase();
    return (orgUsers as any[]).filter((u) => {
      if (!u.principal || u.principal === principal) return false;
      if (!q) return true;
      return (
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
      );
    });
  }, [orgUsers, dmSearch, principal]);

  const invalidateActiveMessages = () => {
    queryClient.invalidateQueries({
      queryKey: ["messages", activeThreadKind, activeThreadId],
    });
  };

  const handleSend = () => {
    if (!messageInput.trim() || !activeThreadId) return;
    const payload =
      activeThreadKind === "channel"
        ? { channelId: activeThreadId, content: messageInput.trim() }
        : { dmId: activeThreadId, content: messageInput.trim() };
    sendMessage.mutate(payload, {
      onSuccess: () => setMessageInput(""),
      onError: (err: any) =>
        toast.error(err?.message || "Failed to send message"),
    });
  };

  const handleEdit = (messageId: string, content: string) => {
    setEditingMessageId(messageId);
    setEditContent(content);
  };

  const handleSaveEdit = (messageId: string) => {
    if (!editContent.trim()) return;
    editMessage.mutate(
      { messageId, content: editContent.trim() },
      {
        onSuccess: () => {
          setEditingMessageId(null);
          setEditContent("");
          invalidateActiveMessages();
        },
        onError: (err: any) =>
          toast.error(err?.message || "Failed to edit message"),
      },
    );
  };

  const handleDelete = (messageId: string) => {
    deleteMessage.mutate(messageId, {
      onSuccess: () => invalidateActiveMessages(),
      onError: (err: any) =>
        toast.error(err?.message || "Failed to delete message"),
    });
  };

  const handleReact = (messageId: string, emoji: string) => {
    reactToMessage.mutate(
      { messageId, emoji },
      {
        onSuccess: () => {
          setEmojiPickerFor(null);
          invalidateActiveMessages();
        },
        onError: (err: any) =>
          toast.error(err?.message || "Failed to add reaction"),
      },
    );
  };

  const handleRemoveReaction = (messageId: string, emoji: string) => {
    removeReaction.mutate(
      { messageId, emoji },
      {
        onSuccess: () => invalidateActiveMessages(),
        onError: (err: any) =>
          toast.error(err?.message || "Failed to remove reaction"),
      },
    );
  };

  const handleCreateChannel = () => {
    if (!newChannelName.trim()) return;
    createChannel.mutate(
      {
        name: newChannelName.trim(),
        description: newChannelDesc.trim(),
        isPublic: newChannelIsPublic,
      },
      {
        onSuccess: (channel: any) => {
          setShowNewChannelModal(false);
          setNewChannelName("");
          setNewChannelDesc("");
          setNewChannelIsPublic(true);
          toast.success("Channel created");
          if (channel?.id) {
            setActiveThreadId(channel.id);
            setActiveThreadKind("channel");
          }
        },
        onError: (err: any) =>
          toast.error(err?.message || "Failed to create channel"),
      },
    );
  };

  const handleStartDM = (targetPrincipal: string) => {
    if (!targetPrincipal.trim()) return;
    createDM.mutate(
      { principal: targetPrincipal.trim() },
      {
        onSuccess: (dm: any) => {
          setShowNewDMModal(false);
          setDmSearch("");
          setManualPrincipal("");
          toast.success("Direct message started");
          if (dm?.id) {
            setActiveThreadId(dm.id);
            setActiveThreadKind("dm");
          }
        },
        onError: (err: any) =>
          toast.error(err?.message || "Failed to start direct message"),
      },
    );
  };

  const handleGenerateGuestToken = () => {
    generateGuestToken.mutate(undefined, {
      onSuccess: (token: string) => {
        setGuestToken(token);
        setShowGuestTokenModal(true);
      },
      onError: (err: any) =>
        toast.error(err?.message || "Failed to generate guest link"),
    });
  };

  const handleCopyGuestToken = () => {
    navigator.clipboard.writeText(guestToken);
    toast.success("Copied to clipboard");
  };

  const handleJoinChannel = (channelId: string) => {
    joinChannel.mutate(channelId, {
      onError: (err: any) =>
        toast.error(err?.message || "Failed to join channel"),
    });
  };

  const handleLeaveChannel = (channelId: string) => {
    leaveChannel.mutate(channelId, {
      onError: (err: any) =>
        toast.error(err?.message || "Failed to leave channel"),
    });
  };

  const handleStartCall = () => {
    if (!activeThreadId) return;
    setCallSessionId(`${activeThreadKind}-${activeThreadId}-${Date.now()}`);
    setCallRecipient(activeName);
    setInCall(true);
  };

  const handleEndCall = () => {
    setInCall(false);
    setCallSessionId(null);
    setCallRecipient(null);
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-white">
      {/* Thread directory */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-[#E2E8F0] bg-white">
        <div className="flex h-14 items-center justify-between border-b border-[#E2E8F0] px-4">
          <span className="font-display text-base font-semibold text-[#0F172A]">
            SovChat
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-[#475569]"
            onClick={handleGenerateGuestToken}
            disabled={generateGuestToken.isPending}
          >
            <Phone className="h-3.5 w-3.5" />
            Meet now
          </Button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div>
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="text-xs font-medium uppercase tracking-wide text-[#475569]">
                Channels
              </span>
              <button
                type="button"
                onClick={() => setShowNewChannelModal(true)}
                className="rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                aria-label="New channel"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {channels.map((c: any) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveThreadId(c.id);
                    setActiveThreadKind("channel");
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    activeThreadId === c.id && activeThreadKind === "channel"
                      ? "bg-[#E6F1FB] font-medium text-[#185FA5]"
                      : "text-[#475569] hover:bg-[#F8FAFC]"
                  }`}
                >
                  <Hash className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{c.name}</span>
                  {(c.unread ?? 0) > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 text-[10px] font-medium text-white">
                      {c.unread}
                    </span>
                  )}
                </button>
              ))}
              {channels.length === 0 && (
                <p className="px-2.5 py-1.5 text-xs text-[#94A3B8]">
                  No channels yet
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="text-xs font-medium uppercase tracking-wide text-[#475569]">
                Direct messages
              </span>
              <button
                type="button"
                onClick={() => setShowNewDMModal(true)}
                className="rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                aria-label="New direct message"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {dms.map((d: any) => {
                const name = dmDisplayName(d);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setActiveThreadId(d.id);
                      setActiveThreadKind("dm");
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      activeThreadId === d.id && activeThreadKind === "dm"
                        ? "bg-[#E6F1FB] font-medium text-[#185FA5]"
                        : "text-[#475569] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <Avatar label={name} size="sm" />
                    <span className="flex-1 truncate">{name}</span>
                  </button>
                );
              })}
              {dms.length === 0 && (
                <p className="px-2.5 py-1.5 text-xs text-[#94A3B8]">
                  No conversations yet
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Conversation */}
      <main className="flex min-w-0 flex-1 flex-col bg-[#F8FAFC]">
        {activeThreadId ? (
          <>
            <header className="flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                {activeThreadKind === "channel" ? (
                  <Hash className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                ) : (
                  <Avatar label={activeName} size="sm" />
                )}
                <h3 className="truncate font-display text-base font-semibold text-[#0F172A]">
                  {activeName}
                </h3>
              </div>
              <div className="flex items-center gap-1">
                {activeThreadKind === "channel" && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-[#475569]"
                      onClick={() => setShowMembersModal(true)}
                    >
                      <Users className="h-4 w-4" />
                      Members
                    </Button>
                    {isMember ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-[#475569]"
                        onClick={() => handleLeaveChannel(activeThreadId)}
                      >
                        <LogOut className="h-4 w-4" />
                        Leave
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-[#475569]"
                        onClick={() => handleJoinChannel(activeThreadId)}
                      >
                        <LogIn className="h-4 w-4" />
                        Join
                      </Button>
                    )}
                  </>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-[#475569]"
                  onClick={handleStartCall}
                  aria-label="Voice call"
                >
                  <Phone className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-[#475569]"
                  onClick={handleStartCall}
                  aria-label="Video call"
                >
                  <Video className="h-4 w-4" />
                </Button>
              </div>
            </header>

            <div className="flex flex-1 overflow-hidden">
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  {activeMessages.length === 0 && (
                    <div className="flex h-full items-center justify-center">
                      <p className="text-sm text-[#94A3B8]">
                        No messages yet — say hello!
                      </p>
                    </div>
                  )}
                  {activeMessages.map((msg: any) => {
                    const senderText = principalText(msg.sender);
                    const isOwn = senderText === principal;
                    const senderName = isOwn ? "You" : displayName(msg.sender);
                    const avatarLabel = isOwn
                      ? (nameByPrincipal.get(principal) ?? "You")
                      : senderName;
                    const reactions: [string, any[]][] = msg.reactions || [];

                    return (
                      <div
                        key={msg.id}
                        className={`group flex gap-3 ${isOwn ? "flex-row-reverse" : ""}`}
                      >
                        <Avatar label={avatarLabel} />
                        <div
                          className={`flex max-w-[70%] flex-col ${isOwn ? "items-end" : "items-start"}`}
                        >
                          <div className="mb-1 flex items-baseline gap-2">
                            <span className="text-xs font-medium text-[#0F172A]">
                              {senderName}
                            </span>
                            <span className="text-[11px] text-[#94A3B8]">
                              {formatTimestamp(msg.created_at)}
                            </span>
                          </div>

                          {editingMessageId === msg.id ? (
                            <div className="flex w-full items-center gap-2">
                              <Input
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                className="flex-1"
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleSaveEdit(msg.id)}
                                aria-label="Save edit"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setEditingMessageId(null)}
                                aria-label="Cancel edit"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div
                              className={`rounded-xl px-3.5 py-2 text-sm leading-relaxed ${
                                msg.deleted
                                  ? "bg-[#F1F5F9] italic text-[#94A3B8]"
                                  : isOwn
                                    ? "rounded-br-sm bg-[#2563EB] text-white"
                                    : "rounded-bl-sm border border-[#E2E8F0] bg-white text-[#0F172A]"
                              }`}
                            >
                              {msg.deleted ? "[message deleted]" : msg.content}
                            </div>
                          )}

                          {!msg.deleted && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {reactions.map(([emoji, reactors]) => {
                                const list = reactors || [];
                                const iReacted = list.some(
                                  (p: any) => principalText(p) === principal,
                                );
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() =>
                                      iReacted
                                        ? handleRemoveReaction(msg.id, emoji)
                                        : handleReact(msg.id, emoji)
                                    }
                                    className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors ${
                                      iReacted
                                        ? "border-[#2563EB] bg-[#E6F1FB] text-[#185FA5]"
                                        : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                                    }`}
                                  >
                                    <span>{emoji}</span>
                                    <span>{list.length}</span>
                                  </button>
                                );
                              })}

                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEmojiPickerFor(
                                      emojiPickerFor === msg.id ? null : msg.id,
                                    )
                                  }
                                  className="rounded-full p-1 text-[#94A3B8] opacity-0 transition-opacity hover:bg-[#F8FAFC] hover:text-[#2563EB] group-hover:opacity-100"
                                  aria-label="Add reaction"
                                >
                                  <Smile className="h-3.5 w-3.5" />
                                </button>
                                {emojiPickerFor === msg.id && (
                                  <div className="absolute z-20 mt-1 flex gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                                    {REACTION_EMOJIS.map((emoji) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={() =>
                                          handleReact(msg.id, emoji)
                                        }
                                        className="rounded p-1 text-base hover:bg-[#F8FAFC]"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {isOwn && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleEdit(msg.id, msg.content)
                                    }
                                    className="rounded-full p-1 text-[#94A3B8] opacity-0 transition-opacity hover:bg-[#F8FAFC] hover:text-[#2563EB] group-hover:opacity-100"
                                    aria-label="Edit message"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(msg.id)}
                                    className="rounded-full p-1 text-[#94A3B8] opacity-0 transition-opacity hover:bg-[#F8FAFC] hover:text-[#A32D2D] group-hover:opacity-100"
                                    aria-label="Delete message"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <div className="border-t border-[#E2E8F0] bg-white px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Input
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder={`Message ${activeThreadKind === "channel" ? `#${activeName}` : activeName}`}
                      className="flex-1"
                    />
                    <Button
                      onClick={handleSend}
                      disabled={sendMessage.isPending || !messageInput.trim()}
                      size="icon"
                      className="bg-[#2563EB] hover:bg-[#1D4ED8]"
                      aria-label="Send message"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {inCall && (
                <div className="w-96 shrink-0 border-l border-[#E2E8F0] bg-white">
                  <VideoCallOverlay
                    sessionId={callSessionId!}
                    onEnd={handleEndCall}
                  />
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <MessageCircle className="h-10 w-10 text-[#E2E8F0]" />
            <p className="text-sm text-[#475569]">
              Select a channel or conversation to start chatting
            </p>
          </div>
        )}
      </main>

      {/* New channel modal */}
      {showNewChannelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
              Create a channel
            </h3>
            <div className="space-y-3">
              <Input
                placeholder="Channel name"
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
              />
              <Input
                placeholder="Description (optional)"
                value={newChannelDesc}
                onChange={(e) => setNewChannelDesc(e.target.value)}
              />
              <label className="flex items-center gap-2 text-sm text-[#475569]">
                <input
                  type="checkbox"
                  checked={newChannelIsPublic}
                  onChange={(e) => setNewChannelIsPublic(e.target.checked)}
                  className="rounded border-[#E2E8F0]"
                />
                Public channel — visible to everyone in the workspace
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                onClick={() => setShowNewChannelModal(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateChannel}
                disabled={createChannel.isPending || !newChannelName.trim()}
                className="bg-[#2563EB] hover:bg-[#1D4ED8]"
              >
                Create channel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* New DM modal */}
      {showNewDMModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
              New direct message
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
              <Input
                placeholder="Search people…"
                value={dmSearch}
                onChange={(e) => setDmSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="max-h-56 space-y-1 overflow-y-auto">
              {dmCandidates.map((u: any) => (
                <button
                  key={u.principal}
                  type="button"
                  onClick={() => handleStartDM(u.principal)}
                  disabled={createDM.isPending}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[#F8FAFC]"
                >
                  <Avatar
                    label={u.fullName || u.email || u.principal}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#0F172A]">
                      {u.fullName || "Unnamed"}
                    </p>
                    <p className="truncate text-xs text-[#94A3B8]">{u.email}</p>
                  </div>
                </button>
              ))}
              {dmCandidates.length === 0 && (
                <p className="px-3 py-2 text-xs text-[#94A3B8]">
                  No matching people
                </p>
              )}
            </div>
            <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
              <p className="text-xs font-medium uppercase tracking-wide text-[#475569]">
                Or enter a principal ID
              </p>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Principal ID"
                  value={manualPrincipal}
                  onChange={(e) => setManualPrincipal(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={() => handleStartDM(manualPrincipal)}
                  disabled={createDM.isPending || !manualPrincipal.trim()}
                  className="bg-[#2563EB] hover:bg-[#1D4ED8]"
                >
                  Start
                </Button>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowNewDMModal(false);
                  setDmSearch("");
                  setManualPrincipal("");
                }}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Guest token modal */}
      {showGuestTokenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
              Guest meeting link
            </h3>
            <p className="text-sm text-[#475569]">
              Share this token with a guest so they can join without a
              SovereignSuite account.
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <code className="flex-1 truncate text-sm text-[#0F172A]">
                {guestToken}
              </code>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleCopyGuestToken}
                aria-label="Copy guest token"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex justify-end pt-2">
              <Button
                onClick={() => setShowGuestTokenModal(false)}
                className="bg-[#2563EB] hover:bg-[#1D4ED8]"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Channel members modal */}
      {showMembersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
              Members of {activeName}
            </h3>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {channelMembers.map((member: any) => {
                const name = displayName(member);
                return (
                  <div
                    key={principalText(member)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2"
                  >
                    <Avatar label={name} size="sm" />
                    <span className="truncate text-sm text-[#0F172A]">
                      {name}
                    </span>
                  </div>
                );
              })}
              {channelMembers.length === 0 && (
                <p className="px-3 py-2 text-xs text-[#94A3B8]">
                  No members found
                </p>
              )}
            </div>
            <div className="flex justify-end pt-2">
              <Button
                variant="ghost"
                onClick={() => setShowMembersModal(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
