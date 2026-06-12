import type { ComplianceProfile, OrgUser, WorkspaceCost } from "@/backend";
import {
  useAddAllowedPrincipalToWorkspace,
  useBusinessUsers,
  useDeployClientWorkspace,
  useIsPlatformAdminQuery,
  useListWorkspaces,
  useRegisterFactory,
  useSetBusinessUserRole,
  useWorkspaceAllowedPrincipals,
  useWorkspaceCosts,
} from "@/hooks/useFactoryQueries";
import { Principal } from "@icp-sdk/core/principal";
import { ChevronDown, ChevronRight, Copy, Plus, X } from "lucide-react";
import { useState } from "react";

function truncate(text: string, len = 16): string {
  return text.length > len ? `${text.slice(0, len)}…` : text;
}

function formatCycles(value: bigint | undefined): string {
  if (value === undefined) return "N/A";
  const n = Number(value);
  if (n >= 1_000_000_000_000)
    return `${(n / 1_000_000_000_000).toFixed(2)}T cycles`;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B cycles`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M cycles`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(2)}K cycles`;
  return `${n.toLocaleString()} cycles`;
}

function formatMemory(value: bigint | undefined): string {
  if (value === undefined) return "N/A";
  const bytes = Number(value);
  if (bytes >= 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 transition-colors"
      data-ocid="platform-admin.copy_button"
    >
      <Copy className="w-3.5 h-3.5" />
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function StaffSection({
  ownerPrincipal,
  workspaceCanisterId,
}: { ownerPrincipal: Principal; workspaceCanisterId: string }) {
  const { data: users, isLoading } = useBusinessUsers(ownerPrincipal);
  const setRoleMutation = useSetBusinessUserRole();
  const { data: allowedList, isLoading: allowedLoading } =
    useWorkspaceAllowedPrincipals(workspaceCanisterId);
  const addAllowedMutation = useAddAllowedPrincipalToWorkspace();
  const [newPrincipal, setNewPrincipal] = useState("");

  async function handleRoleChange(userPrincipal: Principal, newRole: string) {
    const roleVariant =
      newRole === "Org_Admin"
        ? { Org_Admin: null }
        : newRole === "Standard_User"
          ? { Standard_User: null }
          : { Guest: null };
    await setRoleMutation.mutateAsync({
      owner: ownerPrincipal,
      target: userPrincipal,
      role: roleVariant as unknown as import("@/backend").Role,
    });
  }

  const pendingTarget = setRoleMutation.isPending
    ? setRoleMutation.variables?.target.toText()
    : null;

  async function handleAddAllowed(e: React.FormEvent) {
    e.preventDefault();
    if (!newPrincipal.trim()) return;
    try {
      await addAllowedMutation.mutateAsync({
        canisterId: workspaceCanisterId,
        principal: newPrincipal.trim(),
      });
      setNewPrincipal("");
    } catch {
      // error handled by mutation state
    }
  }

  if (isLoading) {
    return (
      <td colSpan={6} className="px-3 py-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
          Loading staff…
        </div>
      </td>
    );
  }

  if (!users || users.length === 0) {
    return (
      <td colSpan={6} className="px-3 py-4">
        <p className="text-sm text-slate-500">No staff members found.</p>
      </td>
    );
  }

  return (
    <td colSpan={6} className="px-3 py-4">
      <div className="space-y-6">
        {/* Staff Table */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Staff — {workspaceCanisterId.slice(0, 8)}…
            {workspaceCanisterId.slice(-4)}
          </p>
          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Principal</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user: OrgUser) => {
                  const isRowPending =
                    pendingTarget === user.principal.toText();
                  return (
                    <tr key={user.principal.toText()}>
                      <td className="px-3 py-2 font-mono text-xs text-slate-600">
                        {user.principal.toText().slice(0, 12)}…
                        {user.principal.toText().slice(-6)}
                      </td>
                      <td className="px-3 py-2 text-sm text-[#0F172A]">
                        {user.full_name || "—"}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={Object.keys(user.role)[0]}
                            onChange={(e) =>
                              handleRoleChange(user.principal, e.target.value)
                            }
                            disabled={isRowPending}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-[#0F172A] focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                            data-ocid="platform-admin.role_select"
                          >
                            <option value="Org_Admin">Org Admin</option>
                            <option value="Standard_User">Standard User</option>
                            <option value="Guest">Guest</option>
                          </select>
                          {isRowPending && (
                            <div className="animate-spin w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full inline-block" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Allow-list Section */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Allow-list
          </p>
          <form onSubmit={handleAddAllowed} className="flex gap-2">
            <input
              type="text"
              value={newPrincipal}
              onChange={(e) => setNewPrincipal(e.target.value)}
              placeholder="Paste principal ID…"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              data-ocid="platform-admin.allowlist.input"
            />
            <button
              type="submit"
              disabled={addAllowedMutation.isPending || !newPrincipal.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
              data-ocid="platform-admin.allowlist.add_button"
            >
              {addAllowedMutation.isPending ? "Adding…" : "Add principal"}
            </button>
          </form>
          {addAllowedMutation.isError && (
            <p className="text-xs text-red-600">
              {addAllowedMutation.error instanceof Error
                ? addAllowedMutation.error.message
                : "Failed to add principal"}
            </p>
          )}
          {allowedLoading ? (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
              Loading allow-list…
            </div>
          ) : !allowedList || allowedList.length === 0 ? (
            <p className="text-sm text-slate-500">No allowed principals yet.</p>
          ) : (
            <div className="overflow-x-auto rounded border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Principal</th>
                    <th className="px-3 py-2">Added by</th>
                    <th className="px-3 py-2">Date added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allowedList.map((entry) => (
                    <tr key={entry.principal.toText()}>
                      <td className="px-3 py-2 font-mono text-xs text-slate-600">
                        {entry.principal.toText().slice(0, 8)}…
                        {entry.principal.toText().slice(-8)}
                        <CopyButton text={entry.principal.toText()} />
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-600">
                        {entry.added_by.toText().slice(0, 8)}…
                        {entry.added_by.toText().slice(-8)}
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-600">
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
      </div>
    </td>
  );
}

function WorkspaceRow({
  cost,
  isExpanded,
  onToggle,
}: { cost: WorkspaceCost; isExpanded: boolean; onToggle: () => void }) {
  return (
    <>
      <tr
        className="border-b hover:bg-slate-50/50 cursor-pointer transition-colors"
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
        tabIndex={0}
        data-ocid="platform-admin.workspace_row"
      >
        <td className="px-3 py-2 text-sm font-medium text-[#0F172A]">
          <div className="flex items-center gap-2">
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            )}
            {cost.company_name}
          </div>
        </td>
        <td className="px-3 py-2 font-mono text-xs text-slate-600">
          {truncate(cost.owner_principal.toText(), 20)}
        </td>
        <td className="px-3 py-2 font-mono text-xs text-slate-600">
          {truncate(cost.canister_id.toText(), 20)}
        </td>
        <td className="px-3 py-2 text-xs text-slate-600">
          {formatCycles(cost.cycles)}
        </td>
        <td className="px-3 py-2 text-xs text-slate-600">
          {formatMemory(cost.memory_size)}
        </td>
      </tr>
      {isExpanded && (
        <tr className="bg-slate-50/30 border-b">
          <StaffSection
            ownerPrincipal={cost.owner_principal}
            workspaceCanisterId={cost.canister_id.toText()}
          />
        </tr>
      )}
    </>
  );
}

const COMPLIANCE_OPTIONS = [
  { label: "HIPAA Medical", value: "HIPAA_Medical" },
  { label: "ABA Legal", value: "ABA_Legal" },
  { label: "High Security Standard", value: "High_Security_Standard" },
] as const;

function AddBusinessModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const deployMutation = useDeployClientWorkspace();
  const registerMutation = useRegisterFactory();
  const [companyName, setCompanyName] = useState("");
  const [compliance, setCompliance] = useState<string>("HIPAA_Medical");
  const [ownerPrincipal, setOwnerPrincipal] = useState("");
  const [deployResult, setDeployResult] = useState<{
    canisterId: string;
    workspaceUrl: string;
  } | null>(null);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDeployResult(null);
    setDeployError(null);
    setIsRegistering(false);

    let principal: Principal;
    try {
      principal = Principal.fromText(ownerPrincipal.trim());
    } catch {
      setDeployError("Invalid owner principal.");
      return;
    }

    const complianceProfile =
      compliance === "HIPAA_Medical"
        ? { HIPAA_Medical: null }
        : compliance === "ABA_Legal"
          ? { ABA_Legal: null }
          : { High_Security_Standard: null };

    try {
      const res = await deployMutation.mutateAsync({
        companyName: companyName.trim(),
        complianceProfile: complianceProfile as unknown as ComplianceProfile,
        ownerPrincipal: principal,
      });
      if (res.__kind__ === "ok") {
        const cid = res.ok.canister_id.toText();
        setDeployResult({
          canisterId: cid,
          workspaceUrl: `https://${cid}.icp0.io`,
        });
        // Auto-register factory with the new workspace
        setIsRegistering(true);
        try {
          await registerMutation.mutateAsync(principal);
        } catch {
          // Registration failure is non-fatal; workspace is already deployed
        }
        setIsRegistering(false);
        setCompanyName("");
        setOwnerPrincipal("");
      } else {
        setDeployError(res.err);
      }
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : String(err));
    }
  }

  function handleClose() {
    setDeployResult(null);
    setDeployError(null);
    setIsRegistering(false);
    setCompanyName("");
    setOwnerPrincipal("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-semibold text-[#0F172A]">Add Business</h3>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            data-ocid="platform-admin.close_modal_button"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {deployResult ? (
            <div className="space-y-4" data-ocid="platform-admin.success_state">
              <div className="rounded-lg bg-green-50 border border-green-200 p-4 space-y-3">
                <p className="text-sm font-semibold text-green-800">
                  Workspace deployed successfully
                  {isRegistering && " · Registering factory…"}
                </p>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Canister ID</p>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2">
                      <code className="text-xs font-mono text-slate-800 break-all">
                        {deployResult.canisterId}
                      </code>
                      <CopyButton text={deployResult.canisterId} />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Workspace URL</p>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2">
                      <code className="text-xs font-mono text-slate-800 break-all">
                        {deployResult.workspaceUrl}
                      </code>
                      <CopyButton text={deployResult.workspaceUrl} />
                    </div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                data-ocid="platform-admin.close_modal_button"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {deployError && (
                <div
                  className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700"
                  data-ocid="platform-admin.error_state"
                >
                  {deployError}
                </div>
              )}
              <div className="space-y-1.5">
                <label
                  htmlFor="company-name"
                  className="text-sm font-medium text-[#0F172A]"
                >
                  Company name
                </label>
                <input
                  id="company-name"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Corp"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  data-ocid="platform-admin.company_name_input"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="compliance-profile"
                  className="text-sm font-medium text-[#0F172A]"
                >
                  Compliance profile
                </label>
                <select
                  id="compliance-profile"
                  value={compliance}
                  onChange={(e) => setCompliance(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  data-ocid="platform-admin.compliance_select"
                >
                  {COMPLIANCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="owner-principal"
                  className="text-sm font-medium text-[#0F172A]"
                >
                  Owner principal
                </label>
                <input
                  id="owner-principal"
                  type="text"
                  required
                  value={ownerPrincipal}
                  onChange={(e) => setOwnerPrincipal(e.target.value)}
                  placeholder="Paste principal here…"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  data-ocid="platform-admin.owner_principal_input"
                />
              </div>
              <button
                type="submit"
                disabled={deployMutation.isPending || isRegistering}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                data-ocid="platform-admin.submit_button"
              >
                {deployMutation.isPending
                  ? "Deploying…"
                  : isRegistering
                    ? "Registering factory…"
                    : "Deploy Workspace"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PlatformAdminPage() {
  const { data: isPlatformAdminData, isLoading: adminCheckLoading } =
    useIsPlatformAdminQuery();
  const isPlatformAdmin = isPlatformAdminData ?? false;

  const [modalOpen, setModalOpen] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const {
    data: costs,
    isLoading: costsLoading,
    error: costsError,
  } = useWorkspaceCosts();

  if (adminCheckLoading) {
    return (
      <div
        className="flex items-center justify-center p-12"
        data-ocid="platform-admin.loading_state"
      >
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
      </div>
    );
  }

  if (!isPlatformAdmin) {
    return (
      <div
        className="p-8 text-sm text-red-600"
        data-ocid="platform-admin.error_state"
      >
        Access denied. This page is for platform admins only.
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8" data-ocid="platform-admin.page">
      <AddBusinessModal open={modalOpen} onClose={() => setModalOpen(false)} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Platform Admin</h1>
          <p className="text-sm text-[#475569]">
            Factory canister: gi3ds-vqaaa-aaaai-ramra-cai
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors"
          data-ocid="platform-admin.add_business_button"
        >
          <Plus className="w-4 h-4" />
          Add business
        </button>
      </div>

      {/* ── Businesses Section (Costs + Staff) ── */}
      <section data-ocid="platform-admin.costs_section">
        <h2 className="mb-3 text-base font-semibold text-[#0F172A]">
          Businesses
        </h2>

        {costsLoading && (
          <p
            className="text-sm text-gray-500"
            data-ocid="platform-admin.costs_loading_state"
          >
            Loading businesses…
          </p>
        )}
        {costsError && (
          <p
            className="text-sm text-red-600"
            data-ocid="platform-admin.costs_error_state"
          >
            Error: {String(costsError)}
          </p>
        )}
        {!costsLoading && costs && costs.length === 0 && (
          <p
            className="text-sm text-gray-500"
            data-ocid="platform-admin.empty_state"
          >
            No businesses found.
          </p>
        )}

        {costs && costs.length > 0 && (
          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Company</th>
                  <th className="px-3 py-2">Owner Principal</th>
                  <th className="px-3 py-2">Canister ID</th>
                  <th className="px-3 py-2">Cycles</th>
                  <th className="px-3 py-2">Memory</th>
                </tr>
              </thead>
              <tbody>
                {costs.map((cost) => (
                  <WorkspaceRow
                    key={cost.canister_id.toText()}
                    cost={cost}
                    isExpanded={expandedRow === cost.canister_id.toText()}
                    onToggle={() =>
                      setExpandedRow(
                        expandedRow === cost.canister_id.toText()
                          ? null
                          : cost.canister_id.toText(),
                      )
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
