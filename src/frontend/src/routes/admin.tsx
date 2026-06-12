import {
  Activity,
  AlertCircle,
  Briefcase,
  CheckCircle,
  Clock,
  Database,
  DownloadCloud,
  Fingerprint,
  FolderOpen,
  Loader2,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Shield,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  type AllowedPrincipalEntry,
  isOrgAdmin,
  useAddAllowedPrincipal,
  useAllowedPrincipals,
  useAuditEvents,
  useInviteUser,
  useOrgUsers,
  useSuspendUser,
} from "../hooks/useAdminQueries";
import type { AuditEvent, CandidRole, OrgUser } from "../hooks/useAdminQueries";

interface Notification {
  message: string;
  type: "success" | "error" | "warning";
}

function formatRole(role: OrgUser["role"]): string {
  return isOrgAdmin(role) ? "Org_Admin" : "Standard_User";
}

function formatStatus(status: OrgUser["status"]): string {
  return status === "active" ? "Active" : "Suspended";
}

function formatTimestamp(ts: number): string {
  return new Date(ts).toUTCString();
}

function AllowlistTab() {
  const { data: allowedList, isLoading } = useAllowedPrincipals();
  const addAllowed = useAddAllowedPrincipal();
  const [inputValue, setInputValue] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inputValue.trim()) return;
    try {
      await addAllowed.mutateAsync(inputValue.trim());
      toast.success("Principal added to allow-list");
      setInputValue("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add principal",
      );
    }
  }

  return (
    <div
      className="border rounded-2xl shadow-sm p-6 space-y-6"
      style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
      data-ocid="admin.allowlist.panel"
    >
      <div className="border-b pb-4" style={{ borderColor: "#E2E8F0" }}>
        <h2
          className="text-lg font-bold flex items-center gap-2"
          style={{ color: "#0F172A" }}
        >
          <Lock className="w-5 h-5" style={{ color: "#2563EB" }} />
          Access Control
        </h2>
        <p className="text-xs mt-1" style={{ color: "#475569" }}>
          Manage which principals are permitted to sign in to this workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3">
        <input
          type="text"
          data-ocid="admin.allowlist.input"
          placeholder="Paste principal ID…"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          className="flex-1 border rounded-xl px-4 py-3 text-sm focus:outline-none transition-all"
          style={{
            background: "#F8FAFC",
            borderColor: "#E2E8F0",
            color: "#0F172A",
          }}
        />
        <button
          type="submit"
          data-ocid="admin.allowlist.add_button"
          disabled={addAllowed.isPending || !inputValue.trim()}
          className="px-5 py-3 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-60"
          style={{ background: "#2563EB" }}
        >
          {addAllowed.isPending ? "Adding…" : "Add to allow-list"}
        </button>
      </form>

      {isLoading ? (
        <div className="space-y-3">
          {["a", "b", "c", "d"].map((k) => (
            <div
              key={k}
              className="h-12 rounded-xl animate-pulse"
              style={{ background: "#F1F5F9" }}
            />
          ))}
        </div>
      ) : !allowedList || allowedList.length === 0 ? (
        <div
          className="text-center py-8"
          data-ocid="admin.allowlist.empty_state"
        >
          <p className="text-sm font-semibold" style={{ color: "#94A3B8" }}>
            No principals on the allow-list yet.
          </p>
        </div>
      ) : (
        <div
          className="overflow-x-auto border rounded-xl"
          style={{ borderColor: "#E2E8F0" }}
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr
                className="border-b"
                style={{
                  background: "#F8FAFC",
                  borderColor: "#E2E8F0",
                }}
              >
                <th className="p-4 font-bold" style={{ color: "#475569" }}>
                  Principal
                </th>
                <th className="p-4 font-bold" style={{ color: "#475569" }}>
                  Added by
                </th>
                <th className="p-4 font-bold" style={{ color: "#475569" }}>
                  Date added
                </th>
              </tr>
            </thead>
            <tbody>
              {allowedList.map((entry: AllowedPrincipalEntry, idx: number) => (
                <tr
                  key={entry.principal.toText()}
                  data-ocid={`admin.allowlist.item.${idx + 1}`}
                  className="border-b transition-colors"
                  style={{ borderColor: "#E2E8F0" }}
                >
                  <td
                    className="p-4 font-mono text-xs"
                    style={{ color: "#0F172A" }}
                  >
                    <div className="flex items-center gap-2">
                      <Fingerprint
                        className="w-3.5 h-3.5"
                        style={{ color: "#2563EB" }}
                      />
                      {entry.principal.toText().slice(0, 8)}…
                      {entry.principal.toText().slice(-8)}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              entry.principal.toText(),
                            );
                            toast.success("Copied to clipboard");
                          } catch {
                            toast.error("Failed to copy");
                          }
                        }}
                        className="ml-1 text-[10px] font-bold px-2 py-0.5 rounded border transition-colors"
                        style={{
                          color: "#2563EB",
                          background: "rgba(37,99,235,0.05)",
                          borderColor: "rgba(37,99,235,0.15)",
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  </td>
                  <td
                    className="p-4 font-mono text-xs"
                    style={{ color: "#475569" }}
                  >
                    {entry.added_by.toText().slice(0, 8)}…
                    {entry.added_by.toText().slice(-8)}
                  </td>
                  <td className="p-4 text-xs" style={{ color: "#475569" }}>
                    {new Date(
                      Number(entry.added_at) / 1_000_000,
                    ).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const { data: orgUsers = [] } = useOrgUsers();
  const { data: auditEvents = [], isLoading: auditLoading } = useAuditEvents();
  const inviteUser = useInviteUser();
  const suspendUser = useSuspendUser();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [activeTab, setActiveTab] = useState<
    "directory" | "audit" | "drive" | "chat" | "allowlist"
  >("directory");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    dept: "",
    phone: "",
    role: { Standard_User: null } as CandidRole,
  });
  const [notification, setNotification] = useState<Notification | null>(null);

  const triggerNotification = (
    message: string,
    type: Notification["type"] = "success",
  ) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.name ||
      !formData.email ||
      !formData.dept ||
      !formData.phone
    ) {
      triggerNotification(
        "Please fill out all pre-registration fields.",
        "error",
      );
      return;
    }
    if (
      orgUsers.some(
        (u) => u.email.toLowerCase() === formData.email.toLowerCase(),
      )
    ) {
      triggerNotification(
        "This corporate email is already whitelisted.",
        "error",
      );
      return;
    }
    try {
      await inviteUser.mutateAsync({
        fullName: formData.name,
        email: formData.email,
        department: formData.dept,
        phone: formData.phone,
        role: formData.role,
      });
      triggerNotification(
        `Successfully whitelisted and invited ${formData.name}!`,
      );
      setFormData({
        name: "",
        email: "",
        dept: "",
        phone: "",
        role: { Standard_User: null } as CandidRole,
      });
    } catch (err) {
      triggerNotification(
        err instanceof Error ? err.message : "Failed to invite employee.",
        "error",
      );
    }
  };

  const toggleUserStatus = async (user: OrgUser) => {
    const shouldSuspend = user.status === "active";
    try {
      await suspendUser.mutateAsync({
        userId: user.id,
        suspend: shouldSuspend,
      });
      const label = shouldSuspend
        ? "suspended from canister access"
        : "re-activated";
      triggerNotification(
        `${user.fullName} is now ${label}.`,
        shouldSuspend ? "warning" : "success",
      );
    } catch (err) {
      triggerNotification(
        err instanceof Error ? err.message : "Failed to update user status.",
        "error",
      );
    }
  };

  const usersForDisplay = orgUsers.map((u) => ({
    ...u,
    displayRole: formatRole(u.role),
    displayStatus: formatStatus(u.status),
  }));

  const filteredUsers = usersForDisplay.filter((user) => {
    const matchesSearch =
      user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === "All" || user.displayRole === filterRole;
    const matchesStatus =
      filterStatus === "All" || user.displayStatus === filterStatus;
    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{ background: "#FFFFFF", color: "#0F172A" }}
    >
      {/* Notification Toast */}
      {notification && (
        <div
          data-ocid="admin.toast"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-5 py-4 rounded-xl shadow-2xl transition-all duration-300 border ${
            notification.type === "error"
              ? "bg-red-50 border-red-200 text-red-800"
              : notification.type === "warning"
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-blue-50 border-blue-200 text-blue-800"
          }`}
        >
          {notification.type === "error" ? (
            <AlertCircle className="w-5 h-5 text-red-600" />
          ) : (
            <CheckCircle className="w-5 h-5 text-blue-600" />
          )}
          <span className="font-semibold text-sm">{notification.message}</span>
        </div>
      )}

      {/* Header */}
      <header
        className="border-b px-4 md:px-8 py-5 sticky top-0 z-40 shadow-sm"
        style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
      >
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-ocid="admin.mobile_menu_toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-lg md:hidden"
              style={{ color: "#475569" }}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
            <div
              className="p-2.5 rounded-xl border hidden sm:block"
              style={{
                background: "rgba(37,99,235,0.1)",
                color: "#2563EB",
                borderColor: "rgba(37,99,235,0.2)",
              }}
            >
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1
                className="text-xl font-bold flex items-center gap-2"
                style={{ color: "#0F172A" }}
              >
                SovereignSuite
                <span
                  className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md border"
                  style={{
                    color: "#2563EB",
                    background: "rgba(37,99,235,0.1)",
                    borderColor: "rgba(37,99,235,0.2)",
                  }}
                >
                  Acme Canister
                </span>
              </h1>
              <p
                className="text-xs hidden sm:block"
                style={{ color: "#475569" }}
              >
                HIPAA_Medical Cryptographic Storage Isolation Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div
              className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-mono"
              style={{
                background: "#F1F5F9",
                borderColor: "#E2E8F0",
                color: "#475569",
              }}
            >
              <Database className="w-4 h-4" style={{ color: "#2563EB" }} />
              Cycles Remaining: 4.82T (~$6.84)
            </div>
            <div className="text-right">
              <div
                className="text-sm font-semibold"
                style={{ color: "#0F172A" }}
              >
                Sarah Jenkins
              </div>
              <div
                className="text-[10px] uppercase font-bold"
                style={{ color: "#2563EB" }}
              >
                Org_Admin Status
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto relative">
        {/* Sidebar */}
        <aside
          className={`md:w-64 border-r shrink-0 p-4 space-y-2 md:block ${
            mobileMenuOpen
              ? "absolute inset-y-0 left-0 z-30 w-64 shadow-2xl"
              : "hidden"
          }`}
          style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
        >
          <div className="space-y-1">
            {(
              [
                { id: "directory", label: "User Directory", Icon: Users },
                { id: "audit", label: "Forensic Audit Logs", Icon: Activity },
                { id: "drive", label: "Sovereign Drive", Icon: FolderOpen },
                { id: "chat", label: "Secure Chat", Icon: MessageSquare },
                { id: "allowlist", label: "Access Control", Icon: Lock },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                data-ocid={`admin.nav.${id}`}
                onClick={() => {
                  setActiveTab(id);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all"
                style={
                  activeTab === id
                    ? {
                        background: "rgba(37,99,235,0.1)",
                        color: "#2563EB",
                        borderLeft: "6px solid #2563EB",
                      }
                    : { color: "#475569" }
                }
              >
                <Icon className="w-5 h-5" />
                {label}
              </button>
            ))}
          </div>

          <div
            className="border-t pt-4 mt-6"
            style={{ borderColor: "#E2E8F0" }}
          >
            <div
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider"
              style={{ color: "#94A3B8" }}
            >
              Compliance Status
            </div>
            <div className="mt-2 space-y-1 px-4">
              <div
                className="flex items-center gap-2 text-xs font-medium"
                style={{ color: "#10B981" }}
              >
                <Lock className="w-3.5 h-3.5" /> HIPAA Secured
              </div>
              <div
                className="flex items-center gap-2 text-xs font-medium"
                style={{ color: "#10B981" }}
              >
                <Lock className="w-3.5 h-3.5" /> ABA Enforced
              </div>
              <div
                className="text-[10px] font-mono mt-2"
                style={{ color: "#94A3B8" }}
              >
                ID: aaaaa-bbb-cc-d
              </div>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 md:p-8 space-y-8 overflow-x-hidden">
          {/* TAB 1: User Directory */}
          {activeTab === "directory" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Invite Form */}
              <div className="lg:col-span-1 space-y-6">
                <div
                  className="border rounded-2xl shadow-sm p-6 space-y-5"
                  style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
                >
                  <div
                    className="border-b pb-4"
                    style={{ borderColor: "#E2E8F0" }}
                  >
                    <h2
                      className="text-lg font-bold flex items-center gap-2"
                      style={{ color: "#0F172A" }}
                    >
                      <UserPlus
                        className="w-5 h-5"
                        style={{ color: "#2563EB" }}
                      />
                      Pre-Register Employee
                    </h2>
                    <p className="text-xs mt-1" style={{ color: "#475569" }}>
                      Whitelist team members and pre-assign access credentials.
                    </p>
                  </div>

                  <form
                    onSubmit={handleInviteSubmit}
                    className="space-y-4 text-sm"
                  >
                    <div>
                      <label
                        htmlFor="inv-name"
                        className="block text-xs font-bold mb-1.5 uppercase"
                        style={{ color: "#475569" }}
                      >
                        Full Name
                      </label>
                      <input
                        id="inv-name"
                        type="text"
                        data-ocid="admin.invite.name_input"
                        placeholder="e.g. Michael Scott"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        className="w-full border rounded-xl px-4 py-3 focus:outline-none transition-all"
                        style={{
                          background: "#F8FAFC",
                          borderColor: "#E2E8F0",
                          color: "#0F172A",
                        }}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="inv-email"
                        className="block text-xs font-bold mb-1.5 uppercase"
                        style={{ color: "#475569" }}
                      >
                        Corporate Email
                      </label>
                      <div className="relative">
                        <Mail
                          className="absolute left-3.5 top-3.5 w-4 h-4"
                          style={{ color: "#94A3B8" }}
                        />
                        <input
                          id="inv-email"
                          type="email"
                          data-ocid="admin.invite.email_input"
                          placeholder="name@company.com"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          className="w-full border rounded-xl pl-11 pr-4 py-3 focus:outline-none transition-all"
                          style={{
                            background: "#F8FAFC",
                            borderColor: "#E2E8F0",
                            color: "#0F172A",
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="inv-dept"
                          className="block text-xs font-bold mb-1.5 uppercase"
                          style={{ color: "#475569" }}
                        >
                          Department
                        </label>
                        <div className="relative">
                          <Briefcase
                            className="absolute left-3 top-3 w-4 h-4"
                            style={{ color: "#94A3B8" }}
                          />
                          <input
                            id="inv-dept"
                            type="text"
                            data-ocid="admin.invite.dept_input"
                            placeholder="e.g. Legal"
                            value={formData.dept}
                            onChange={(e) =>
                              setFormData({ ...formData, dept: e.target.value })
                            }
                            className="w-full border rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none transition-all"
                            style={{
                              background: "#F8FAFC",
                              borderColor: "#E2E8F0",
                              color: "#0F172A",
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="inv-phone"
                          className="block text-xs font-bold mb-1.5 uppercase"
                          style={{ color: "#475569" }}
                        >
                          Phone Number
                        </label>
                        <div className="relative">
                          <Phone
                            className="absolute left-3 top-3 w-4 h-4"
                            style={{ color: "#94A3B8" }}
                          />
                          <input
                            id="inv-phone"
                            type="text"
                            data-ocid="admin.invite.phone_input"
                            placeholder="+1 (555) 000-0000"
                            value={formData.phone}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                phone: e.target.value,
                              })
                            }
                            className="w-full border rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none transition-all"
                            style={{
                              background: "#F8FAFC",
                              borderColor: "#E2E8F0",
                              color: "#0F172A",
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="inv-role"
                        className="block text-xs font-bold mb-1.5 uppercase"
                        style={{ color: "#475569" }}
                      >
                        Workspace Access Role
                      </label>
                      <select
                        id="inv-role"
                        data-ocid="admin.invite.role_select"
                        value={
                          isOrgAdmin(formData.role)
                            ? "Org_Admin"
                            : "Standard_User"
                        }
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            role: (e.target.value === "Org_Admin"
                              ? { Org_Admin: null }
                              : { Standard_User: null }) as CandidRole,
                          })
                        }
                        className="w-full border rounded-xl px-4 py-3 focus:outline-none font-semibold cursor-pointer"
                        style={{
                          background: "#F8FAFC",
                          borderColor: "#E2E8F0",
                          color: "#0F172A",
                        }}
                      >
                        <option value="Standard_User">
                          Standard_User (Collaboration Only)
                        </option>
                        <option value="Org_Admin">
                          Org_Admin (Full Compliance Access)
                        </option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      data-ocid="admin.invite.submit_button"
                      disabled={inviteUser.isPending}
                      className="w-full text-white font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
                      style={{ background: "#2563EB" }}
                    >
                      {inviteUser.isPending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Plus className="w-5 h-5" />
                      )}
                      {inviteUser.isPending
                        ? "Whitelisting…"
                        : "Whitelist & Invite Employee"}
                    </button>
                  </form>
                </div>
              </div>

              {/* Directory */}
              <div className="lg:col-span-2 space-y-6">
                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div
                    className="border rounded-xl p-4 flex items-center gap-3 shadow-sm"
                    style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
                  >
                    <div
                      className="p-2 rounded-lg"
                      style={{ background: "#EFF6FF", color: "#2563EB" }}
                    >
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "#475569" }}
                      >
                        Total Roster
                      </div>
                      <div
                        className="text-lg font-bold"
                        style={{ color: "#0F172A" }}
                      >
                        {orgUsers.length} Employees
                      </div>
                    </div>
                  </div>
                  <div
                    className="border rounded-xl p-4 flex items-center gap-3 shadow-sm"
                    style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
                  >
                    <div
                      className="p-2 rounded-lg"
                      style={{ background: "#F0FDF4", color: "#10B981" }}
                    >
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "#475569" }}
                      >
                        Active Seats
                      </div>
                      <div
                        className="text-lg font-bold"
                        style={{ color: "#0F172A" }}
                      >
                        {
                          usersForDisplay.filter(
                            (u) => u.displayStatus === "Active",
                          ).length
                        }{" "}
                        Active
                      </div>
                    </div>
                  </div>
                  <div
                    className="border rounded-xl p-4 flex items-center gap-3 shadow-sm"
                    style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
                  >
                    <div
                      className="p-2 rounded-lg"
                      style={{ background: "#FEF2F2", color: "#EF4444" }}
                    >
                      <UserX className="w-5 h-5" />
                    </div>
                    <div>
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "#475569" }}
                      >
                        Suspended
                      </div>
                      <div
                        className="text-lg font-bold"
                        style={{ color: "#0F172A" }}
                      >
                        {
                          usersForDisplay.filter(
                            (u) => u.displayStatus === "Suspended",
                          ).length
                        }{" "}
                        Archived
                      </div>
                    </div>
                  </div>
                </div>

                {/* Directory Table */}
                <div
                  className="border rounded-2xl shadow-sm p-6 space-y-4"
                  style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
                >
                  <div
                    className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4"
                    style={{ borderColor: "#E2E8F0" }}
                  >
                    <div>
                      <h2
                        className="text-lg font-bold flex items-center gap-2"
                        style={{ color: "#0F172A" }}
                      >
                        <Users
                          className="w-5 h-5"
                          style={{ color: "#2563EB" }}
                        />
                        Employee Canister Directory
                      </h2>
                      <p className="text-xs mt-1" style={{ color: "#475569" }}>
                        Real-time status of cryptographically whitelisted
                        enclaves.
                      </p>
                    </div>
                  </div>

                  {/* Filters */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="relative">
                      <Search
                        className="absolute left-3 top-3 w-4 h-4"
                        style={{ color: "#94A3B8" }}
                      />
                      <input
                        type="text"
                        data-ocid="admin.directory.search_input"
                        placeholder="Search name, email, department..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full border rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none transition-all"
                        style={{
                          background: "#F8FAFC",
                          borderColor: "#E2E8F0",
                          color: "#0F172A",
                        }}
                      />
                    </div>
                    <select
                      data-ocid="admin.directory.role_filter"
                      value={filterRole}
                      onChange={(e) => setFilterRole(e.target.value)}
                      className="w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none cursor-pointer"
                      style={{
                        background: "#F8FAFC",
                        borderColor: "#E2E8F0",
                        color: "#0F172A",
                      }}
                    >
                      <option value="All">Filter by Role: All</option>
                      <option value="Org_Admin">Org_Admin</option>
                      <option value="Standard_User">Standard_User</option>
                    </select>
                    <select
                      data-ocid="admin.directory.status_filter"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="w-full border rounded-xl px-3 py-2.5 text-xs focus:outline-none cursor-pointer"
                      style={{
                        background: "#F8FAFC",
                        borderColor: "#E2E8F0",
                        color: "#0F172A",
                      }}
                    >
                      <option value="All">Filter by Status: All</option>
                      <option value="Active">Active</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </div>

                  {/* Table */}
                  <div
                    className="overflow-x-auto border rounded-xl"
                    style={{ borderColor: "#E2E8F0" }}
                  >
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr
                          className="border-b"
                          style={{
                            background: "#F8FAFC",
                            borderColor: "#E2E8F0",
                          }}
                        >
                          <th
                            className="p-4 font-bold"
                            style={{ color: "#475569" }}
                          >
                            Employee Details
                          </th>
                          <th
                            className="p-4 font-bold"
                            style={{ color: "#475569" }}
                          >
                            Department & Phone
                          </th>
                          <th
                            className="p-4 font-bold"
                            style={{ color: "#475569" }}
                          >
                            Security Role
                          </th>
                          <th
                            className="p-4 font-bold"
                            style={{ color: "#475569" }}
                          >
                            II Anchor
                          </th>
                          <th
                            className="p-4 font-bold"
                            style={{ color: "#475569" }}
                          >
                            Canister Status
                          </th>
                          <th
                            className="p-4 font-bold text-center"
                            style={{ color: "#475569" }}
                          >
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              data-ocid="admin.directory.empty_state"
                              className="p-8 text-center font-semibold"
                              style={{ color: "#94A3B8" }}
                            >
                              No employees found matching the security
                              parameters.
                            </td>
                          </tr>
                        ) : (
                          filteredUsers.map((user, idx) => (
                            <tr
                              key={user.id}
                              data-ocid={`admin.directory.item.${idx + 1}`}
                              className="border-b transition-colors"
                              style={{ borderColor: "#E2E8F0" }}
                            >
                              <td className="p-4 space-y-1">
                                <div
                                  className="font-bold"
                                  style={{ color: "#0F172A" }}
                                >
                                  {user.fullName}
                                </div>
                                <div
                                  className="text-[10px]"
                                  style={{ color: "#475569" }}
                                >
                                  {user.email}
                                </div>
                              </td>
                              <td className="p-4 space-y-1">
                                <div
                                  className="font-semibold"
                                  style={{ color: "#0F172A" }}
                                >
                                  {user.department}
                                </div>
                                <div
                                  className="text-[10px]"
                                  style={{ color: "#475569" }}
                                >
                                  {user.phone}
                                </div>
                              </td>
                              <td className="p-4">
                                <span
                                  className="px-2.5 py-1 rounded-md font-mono font-bold text-[10px] border"
                                  style={
                                    user.displayRole === "Org_Admin"
                                      ? {
                                          background: "#FAF5FF",
                                          color: "#7C3AED",
                                          borderColor: "#DDD6FE",
                                        }
                                      : {
                                          background: "#EFF6FF",
                                          color: "#2563EB",
                                          borderColor: "#BFDBFE",
                                        }
                                  }
                                >
                                  {user.displayRole}
                                </span>
                              </td>
                              <td
                                className="p-4 font-mono font-semibold"
                                style={{ color: "#475569" }}
                              >
                                {user.principal ? (
                                  <span className="flex items-center gap-1">
                                    <Fingerprint
                                      className="w-3.5 h-3.5"
                                      style={{ color: "#2563EB" }}
                                    />
                                    {`${user.principal.slice(0, 10)}...`}
                                  </span>
                                ) : (
                                  <span
                                    className="flex items-center gap-1"
                                    style={{ color: "#F97316" }}
                                  >
                                    <Fingerprint className="w-3.5 h-3.5 animate-pulse" />
                                    Pending Bind
                                  </span>
                                )}
                              </td>
                              <td className="p-4">
                                <span
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[10px]"
                                  style={
                                    user.displayStatus === "Active"
                                      ? {
                                          background: "#F0FDF4",
                                          color: "#16A34A",
                                        }
                                      : {
                                          background: "#FEF2F2",
                                          color: "#DC2626",
                                        }
                                  }
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{
                                      background:
                                        user.displayStatus === "Active"
                                          ? "#22C55E"
                                          : "#EF4444",
                                    }}
                                  />
                                  {user.displayStatus}
                                </span>
                              </td>
                              <td className="p-4 text-center">
                                <button
                                  type="button"
                                  data-ocid={`admin.directory.toggle_status.${idx + 1}`}
                                  onClick={() => toggleUserStatus(user)}
                                  className="px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 mx-auto"
                                  style={
                                    user.displayStatus === "Active"
                                      ? {
                                          background: "#FEF2F2",
                                          borderColor: "#FECACA",
                                          color: "#B91C1C",
                                        }
                                      : {
                                          background: "#F0FDF4",
                                          borderColor: "#BBF7D0",
                                          color: "#15803D",
                                        }
                                  }
                                >
                                  {user.displayStatus === "Active" ? (
                                    <>
                                      <UserX className="w-3.5 h-3.5" /> Suspend
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5" />{" "}
                                      Activate
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Forensic Audit Log */}
          {activeTab === "audit" && (
            <div
              className="border rounded-2xl shadow-sm p-6 space-y-6"
              style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
            >
              <div
                className="border-b pb-4 flex justify-between items-center flex-wrap gap-4"
                style={{ borderColor: "#E2E8F0" }}
              >
                <div>
                  <h2
                    className="text-lg font-bold flex items-center gap-2"
                    style={{ color: "#0F172A" }}
                  >
                    <Activity
                      className="w-5 h-5"
                      style={{ color: "#2563EB" }}
                    />
                    Unified Forensic Audit Log (ICP Stable Memory)
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: "#475569" }}>
                    Permanent, append-only chronological record required for
                    HIPAA / ABA regulatory standards.
                  </p>
                </div>
                <span
                  className="text-[10px] font-bold px-2.5 py-1 rounded-md border"
                  style={{
                    background: "rgba(16,185,129,0.1)",
                    color: "#10B981",
                    borderColor: "rgba(16,185,129,0.2)",
                  }}
                >
                  Secure Append Only
                </span>
              </div>

              <div
                className="space-y-3 max-h-[500px] overflow-y-auto pr-2"
                data-ocid="admin.audit.list"
              >
                {auditLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2
                      className="w-6 h-6 animate-spin"
                      style={{ color: "#2563EB" }}
                    />
                  </div>
                ) : (
                  auditEvents?.map((log, idx) => (
                    <div
                      key={String(log.action) + String(log.timestamp)}
                      data-ocid={`admin.audit.item.${idx + 1}`}
                      className="border p-4 rounded-xl space-y-2 font-mono text-xs transition-all"
                      style={{ background: "#F8FAFC", borderColor: "#E2E8F0" }}
                    >
                      <div
                        className="flex flex-col sm:flex-row justify-between items-start sm:items-center text-[10px] border-b pb-2 mb-1.5 gap-1.5"
                        style={{ color: "#475569", borderColor: "#E2E8F0" }}
                      >
                        <div>
                          <span
                            className="font-bold px-2.5 py-0.5 rounded border mr-2"
                            style={{
                              color: "#2563EB",
                              background: "rgba(37,99,235,0.05)",
                              borderColor: "rgba(37,99,235,0.15)",
                            }}
                          >
                            {log.action}
                          </span>
                          <span className="font-semibold">
                            Operator:{" "}
                            {log.principal
                              ? `${log.principal.slice(0, 20)}...`
                              : "System"}
                          </span>
                        </div>
                        <div
                          className="font-semibold flex items-center gap-1"
                          style={{ color: "#94A3B8" }}
                        >
                          <Clock className="w-3.5 h-3.5" />{" "}
                          {formatTimestamp(log.timestamp)}
                        </div>
                      </div>
                      <p
                        style={{ color: "#0F172A" }}
                        className="leading-relaxed pl-1"
                      >
                        {log.target}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Sovereign Drive */}
          {activeTab === "drive" && (
            <div
              className="border rounded-2xl p-8 space-y-6 text-center"
              style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
              data-ocid="admin.drive.panel"
            >
              <div className="max-w-md mx-auto space-y-4">
                <div
                  className="mx-auto w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "#EFF6FF", color: "#2563EB" }}
                >
                  <FolderOpen className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold" style={{ color: "#0F172A" }}>
                  Sovereign Cloud Drive
                </h2>
                <p className="text-xs" style={{ color: "#475569" }}>
                  Upload corporate files, images, and client reports straight
                  into decentralized, zero-knowledge on-chain blob storage.
                </p>
                <div
                  className="border-2 border-dashed rounded-2xl p-8 transition-all cursor-pointer"
                  style={{ borderColor: "#E2E8F0", background: "#F8FAFC" }}
                  data-ocid="admin.drive.dropzone"
                >
                  <DownloadCloud
                    className="w-8 h-8 mx-auto mb-2"
                    style={{ color: "#94A3B8" }}
                  />
                  <p
                    className="text-xs font-semibold"
                    style={{ color: "#0F172A" }}
                  >
                    Drag &amp; drop files here to upload
                  </p>
                  <p className="text-[10px] mt-1" style={{ color: "#94A3B8" }}>
                    Files are instantly encrypted before hitting the canister
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Secure Chat */}
          {activeTab === "chat" && (
            <div
              className="border rounded-2xl p-8 space-y-6 text-center"
              style={{ background: "#FFFFFF", borderColor: "#E2E8F0" }}
              data-ocid="admin.chat.panel"
            >
              <div className="max-w-md mx-auto space-y-4">
                <div
                  className="mx-auto w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "#EFF6FF", color: "#2563EB" }}
                >
                  <MessageSquare className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold" style={{ color: "#0F172A" }}>
                  Secure Team Chat Rooms
                </h2>
                <p className="text-xs" style={{ color: "#475569" }}>
                  Communicate in real-time with standard project rooms, public
                  company channels, and encrypted 1-on-1 direct messages.
                </p>
                <div
                  className="border rounded-xl p-4 text-left font-mono text-xs space-y-2"
                  style={{ background: "#F8FAFC", borderColor: "#E2E8F0" }}
                >
                  <div
                    className="flex items-center gap-1.5 text-[10px] font-bold"
                    style={{ color: "#2563EB" }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full animate-pulse"
                      style={{ background: "#10B981" }}
                    />
                    SYSTEM STATUS: ONLINE
                  </div>
                  <p className="leading-relaxed" style={{ color: "#475569" }}>
                    OpenChat WebRTC signaling engine initialized on-chain.
                    Peer-to-peer secure audio/video channel tunnels enabled.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Access Control (Allow-list) */}
          {activeTab === "allowlist" && <AllowlistTab />}
        </main>
      </div>

      {/* Footer */}
      <footer
        className="border-t text-center py-4 text-[10px] font-semibold uppercase tracking-wider"
        style={{
          background: "#FFFFFF",
          borderColor: "#E2E8F0",
          color: "#94A3B8",
        }}
      >
        Powered by Internet Computer Protocol (ICP) • Stable Memory Enforced
      </footer>
    </div>
  );
}
