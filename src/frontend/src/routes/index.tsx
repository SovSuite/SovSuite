import { createActor } from "@/backend";
import { useOrgUsers } from "@/hooks/useAdminQueries";
import {
  useChannels,
  useDMs,
  useEventsWindow,
} from "@/hooks/useMessagingQueries";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronRight,
  FileText,
  Folder,
  Hash,
  Lock,
  MessageSquare,
  Plus,
  Send,
  Shield,
  Upload,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { useMemo } from "react";

// ── Helpers ─────────────────────────────────────────────────────────────────

function principalText(value: any): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value.toText === "function") return value.toText();
  return String(value);
}

function greetingForHour(hour: number): string {
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatRelativeTime(ns: any): string {
  const ms = Number(ns) / 1_000_000;
  if (!ms || Number.isNaN(ms)) return "";
  const diff = Date.now() - ms;
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return new Date(ms).toLocaleDateString();
}

function humanFileSize(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

// Map audit action codes to friendly labels + icon hints
function readableAction(action: string): {
  label: string;
  icon: any;
  tint: string;
} {
  const a = action.toUpperCase();
  if (a.includes("MESSAGE") && (a.includes("SEND") || a.includes("SENT")))
    return { label: "sent a message", icon: MessageSquare, tint: "#2563EB" };
  if (a.includes("CHANNEL") && a.includes("CREATE"))
    return { label: "created a channel", icon: Hash, tint: "#7C3AED" };
  if (a.includes("DM") && (a.includes("CREATE") || a.includes("INITIATE")))
    return { label: "started a DM", icon: MessageSquare, tint: "#2563EB" };
  if (a.includes("FILE") && a.includes("UPLOAD"))
    return { label: "uploaded a file", icon: Upload, tint: "#0891B2" };
  if (a.includes("FILE") && a.includes("DELETE"))
    return { label: "deleted a file", icon: FileText, tint: "#DC2626" };
  if (a.includes("USER") && a.includes("INVITE"))
    return { label: "invited a teammate", icon: UserPlus, tint: "#16A34A" };
  if (a.includes("USER") && (a.includes("ACTIVATE") || a.includes("JOIN")))
    return { label: "joined the workspace", icon: UserPlus, tint: "#16A34A" };
  if (a.includes("EMAIL") && (a.includes("SEND") || a.includes("SENT")))
    return { label: "sent an email", icon: Send, tint: "#0891B2" };
  if (a.startsWith("DOC"))
    return { label: "worked on a document", icon: FileText, tint: "#7C3AED" };
  const cleaned = action
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^(chat|email|file|user|doc|sheet|presentation) /, "");
  return { label: cleaned, icon: Zap, tint: "#475569" };
}

// ── Inline hooks for company + drive files (backend functions already exist) ──

function useCompany() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: ["company"],
    queryFn: async () => {
      if (!actor) return null;
      const result = await (actor as unknown as any).get_company();
      if (Array.isArray(result) && result.length > 0) return result[0];
      if (result && typeof result === "object" && "name" in result)
        return result;
      return null;
    },
    enabled: !!actor && !isFetching,
  });
}

function useDriveFiles() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: ["driveFiles"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as unknown as any).list_drive_files();
      return Array.isArray(result) ? result : [];
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Component ───────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { identity } = useInternetIdentity();
  const principal = identity?.getPrincipal().toText() ?? "";

  const { data: company } = useCompany();
  const { data: orgUsers = [] } = useOrgUsers();
  const { data: channels = [] } = useChannels();
  const { data: dms = [] } = useDMs();
  const { data: events = [] } = useEventsWindow();
  const { data: driveFiles = [] } = useDriveFiles();

  const myUser = useMemo(() => {
    return (orgUsers as any[]).find((u) => principalText(u.id) === principal);
  }, [orgUsers, principal]);

  const firstName = myUser?.name
    ? (myUser.name as string).trim().split(/\s+/)[0]
    : "";
  const greeting = greetingForHour(new Date().getHours());

  const activeUsersCount = useMemo(
    () =>
      (orgUsers as any[]).filter((u: any) => u.status && "Active" in u.status)
        .length,
    [orgUsers],
  );
  const totalStorageBytes = useMemo(
    () =>
      (driveFiles as any[]).reduce(
        (sum, f: any) => sum + Number(f.size_bytes || 0),
        0,
      ),
    [driveFiles],
  );

  const topChannels = useMemo(() => {
    const list = [...(channels as any[])];
    list.sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)));
    return list.slice(0, 6).map((c: any) => ({ ...c, idStr: String(c.id) }));
  }, [channels]);

  const recentActivity = useMemo(() => {
    const list = [...(events as any[])];
    list.sort((a: any, b: any) => Number(b.timestamp) - Number(a.timestamp));
    return list.slice(0, 8);
  }, [events]);

  const userByPrincipal = useMemo(() => {
    const m = new Map<string, string>();
    for (const u of orgUsers as any[]) {
      m.set(principalText(u.id), u.name || "Unknown");
    }
    return m;
  }, [orgUsers]);

  return (
    <div className="space-y-6">
      {/* ─── Greeting + status pills ─── */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">
            {greeting}
            {firstName ? `, ${firstName}` : ""} 👋
          </h1>
          <p className="text-[#475569]">
            {company?.name ? (
              <>
                Here's what's happening at{" "}
                <strong className="text-[#0F172A]">{company.name}</strong>{" "}
                today.
              </>
            ) : (
              "Your sovereign workspace is ready to use."
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 font-medium text-[#15803D]">
            <Shield className="h-3 w-3" /> Sovereign
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-1 font-medium text-[#1D4ED8]">
            <Lock className="h-3 w-3" /> Internet Identity
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF5FF] px-2.5 py-1 font-medium text-[#7C3AED]">
            <Zap className="h-3 w-3" /> On-chain
          </span>
        </div>
      </header>

      {/* ─── Stats row ─── */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Team members"
          value={String(activeUsersCount)}
          icon={Users}
          tint="#2563EB"
        />
        <StatCard
          label="Active channels"
          value={String((channels as any[]).length)}
          icon={Hash}
          tint="#7C3AED"
        />
        <StatCard
          label="Direct messages"
          value={String((dms as any[]).length)}
          icon={MessageSquare}
          tint="#0891B2"
        />
        <StatCard
          label="Files stored"
          value={String((driveFiles as any[]).length)}
          secondary={humanFileSize(totalStorageBytes)}
          icon={Folder}
          tint="#16A34A"
        />
      </div>

      {/* ─── Activity feed + Quick actions ─── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.05)]">
          <header className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Recent activity
            </h2>
            <Link
              to={"/admin" as any}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
            >
              Audit log <ChevronRight className="h-3 w-3" />
            </Link>
          </header>

          {recentActivity.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#94A3B8]">
              No activity yet — start a conversation or invite a teammate to get
              going.
            </div>
          ) : (
            <ol className="space-y-3">
              {recentActivity.map((evt: any) => {
                const meta = readableAction(String(evt.action || ""));
                const Icon = meta.icon;
                const who =
                  userByPrincipal.get(principalText(evt.principal)) ||
                  "Someone";
                return (
                  <li
                    key={String(evt.id)}
                    className="flex items-start gap-3 rounded-lg border border-transparent px-2 py-1.5 transition-colors hover:border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  >
                    <div
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{ background: `${meta.tint}1A` }}
                    >
                      <Icon className="h-4 w-4" style={{ color: meta.tint }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[#0F172A]">
                        <span className="font-medium">{who}</span>{" "}
                        <span className="text-[#475569]">{meta.label}</span>
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {formatRelativeTime(evt.timestamp)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.05)]">
          <h2 className="mb-4 font-display text-base font-semibold text-[#0F172A]">
            Quick actions
          </h2>
          <div className="space-y-2">
            <QuickAction
              to="/messaging"
              icon={Send}
              label="Compose a message"
              tint="#2563EB"
            />
            <QuickAction
              to="/messaging"
              icon={Plus}
              label="Create a channel"
              tint="#7C3AED"
            />
            <QuickAction
              to="/admin"
              icon={UserPlus}
              label="Invite a teammate"
              tint="#16A34A"
            />
            <QuickAction
              to="/admin"
              icon={Upload}
              label="Upload a file"
              tint="#0891B2"
            />
          </div>
        </aside>
      </div>

      {/* ─── Your channels ─── */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.05)]">
        <header className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            Your channels
          </h2>
          <Link
            to={"/messaging" as any}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
          >
            Open SovChat <ChevronRight className="h-3 w-3" />
          </Link>
        </header>
        {topChannels.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#94A3B8]">
            You're not in any channels yet.{" "}
            <Link
              to={"/messaging" as any}
              className="font-medium text-[#2563EB] hover:underline"
            >
              Create your first channel
            </Link>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {topChannels.map((c: any) => (
              <Link
                key={c.idStr}
                to={"/messaging" as any}
                className="group flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 transition-all hover:border-[#2563EB] hover:bg-white hover:shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Hash className="h-4 w-4 shrink-0 text-[#475569]" />
                  <span className="truncate text-sm font-medium text-[#0F172A]">
                    {c.name}
                  </span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#CBD5E1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2563EB]" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ─── Security strip ─── */}
      <section className="rounded-xl border border-[#E2E8F0] bg-gradient-to-br from-[#F8FAFC] to-white p-6">
        <header className="mb-3 flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#15803D]" />
          <h2 className="font-display text-sm font-semibold text-[#0F172A]">
            Your workspace security
          </h2>
        </header>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SecurityItem
            label="Email encryption"
            value="vetKD E2E"
            description="Suite-to-suite messages"
          />
          <SecurityItem
            label="Authentication"
            value="Internet Identity"
            description="Passkeys + biometrics"
          />
          <SecurityItem
            label="Data storage"
            value="On-chain"
            description="ICP — no Big Tech"
          />
          <SecurityItem
            label="Isolation"
            value="Per-org canister"
            description="Your data, your canister"
          />
        </div>
      </section>

      {/* ─── Principal footer (subtle) ─── */}
      {principal && (
        <div className="text-center">
          <p className="font-mono text-[10px] text-[#CBD5E1]">
            Principal: {principal.slice(0, 16)}…{principal.slice(-8)}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Subcomponents ───────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  secondary,
  secondaryTint = "#16A34A",
  icon: Icon,
  tint,
}: {
  label: string;
  value: string;
  secondary?: string;
  secondaryTint?: string;
  icon: any;
  tint: string;
}) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.05)] transition-all hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-[#94A3B8]">
            {label}
          </p>
          <p className="font-display text-2xl font-bold text-[#0F172A]">
            {value}
          </p>
          {secondary && (
            <p
              className="text-[11px] font-medium"
              style={{ color: secondaryTint }}
            >
              {secondary}
            </p>
          )}
        </div>
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ background: `${tint}1A` }}
        >
          <Icon className="h-4 w-4" style={{ color: tint }} />
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  to,
  icon: Icon,
  label,
  tint,
}: {
  to: string;
  icon: any;
  label: string;
  tint: string;
}) {
  return (
    <Link
      to={to as any}
      className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-sm text-[#0F172A] transition-all hover:border-[#E2E8F0] hover:bg-[#F8FAFC]"
    >
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        style={{ background: `${tint}1A` }}
      >
        <Icon className="h-4 w-4" style={{ color: tint }} />
      </div>
      <span className="flex-1 font-medium">{label}</span>
      <ArrowRight className="h-3.5 w-3.5 text-[#CBD5E1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2563EB]" />
    </Link>
  );
}

function SecurityItem({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-wide text-[#94A3B8]">
        {label}
      </p>
      <div className="mt-0.5 flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
        <span className="text-sm font-semibold text-[#0F172A]">{value}</span>
      </div>
      <p className="text-[11px] text-[#64748B]">{description}</p>
    </div>
  );
}

export default DashboardPage;
