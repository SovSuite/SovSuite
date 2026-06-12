import { ExternalBlob, createActor } from "@/backend";
import type {
  ComplianceProfile,
  OrgUser,
  Role,
  WorkspaceCost,
  WorkspaceRecord,
} from "@/backend";
import { createFactoryActor } from "@/factory";
import { useActor } from "@caffeineai/core-infrastructure";
import { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AllowedPrincipalEntry } from "./useAdminQueries";
// ── Check if current caller is the platform admin ───────────────────────
// Returns the raw query object so callers can check isLoading
export function useIsPlatformAdminQuery() {
  const { actor, isFetching } = useActor(createFactoryActor);
  return useQuery<boolean>({
    queryKey: ["isPlatformAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      // is_platform_admin was added to main.mo after the last bindgen run.
      // Cast to include the new method until bindings are regenerated.
      const a = actor as typeof actor & {
        is_platform_admin: () => Promise<boolean>;
      };
      return a.is_platform_admin();
    },
    enabled: !!actor && !isFetching,
  });
}

// Convenience wrapper — returns boolean (false while loading)
export function useIsPlatformAdmin(): boolean {
  const { data } = useIsPlatformAdminQuery();
  return data ?? false;
}

// ── List all provisioned workspaces ──────────────────────────────────────
export function useListWorkspaces() {
  const { actor, isFetching } = useActor(createFactoryActor);
  return useQuery<WorkspaceRecord[]>({
    queryKey: ["factory", "list_workspaces"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.list_workspaces();
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Get cycles/memory costs per workspace ────────────────────────────────
export function useWorkspaceCosts() {
  const { actor, isFetching } = useActor(createFactoryActor);
  return useQuery<WorkspaceCost[]>({
    queryKey: ["factory", "workspace_costs"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.get_workspace_costs();
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Get platform audit log ───────────────────────────────────────────────
export function useAuditLog() {
  const { actor, isFetching } = useActor(createFactoryActor);
  return useQuery({
    queryKey: ["factory", "audit_log"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.get_audit_log();
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Register factory with a workspace (one-time per business) ─────────────
export function useRegisterFactory() {
  const { actor } = useActor(createFactoryActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ownerPrincipal: Principal) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.register_factory_with_workspace(ownerPrincipal);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["factory"] });
    },
  });
}

// ── Get users for a specific business workspace ───────────────────────────
export function useBusinessUsers(ownerPrincipal: Principal | null) {
  const { actor, isFetching } = useActor(createFactoryActor);
  return useQuery<OrgUser[]>({
    queryKey: ["factory", "business_users", ownerPrincipal?.toText()],
    queryFn: async () => {
      if (!actor || !ownerPrincipal) return [];
      const result = await actor.get_business_users(ownerPrincipal);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    enabled: !!actor && !isFetching && !!ownerPrincipal,
  });
}

// ── Set a user's role within a business workspace ────────────────────────
export function useSetBusinessUserRole() {
  const { actor } = useActor(createFactoryActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      owner,
      target,
      role,
    }: {
      owner: Principal;
      target: Principal;
      role: Role;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.set_business_user_role(owner, target, role);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["factory", "business_users", variables.owner.toText()],
      });
    },
  });
}

// ── Deploy a new client workspace ────────────────────────────────────────
export function useWorkspaceAllowedPrincipals(canisterId: string | null) {
  const { actor, isFetching } = useActor(() =>
    createActor(
      canisterId ?? "",
      async () => new Uint8Array(),
      async () => ExternalBlob.fromBytes(new Uint8Array()),
    ),
  );
  return useQuery<AllowedPrincipalEntry[]>({
    queryKey: ["workspaceAllowedPrincipals", canisterId],
    queryFn: async () => {
      if (!actor || !canisterId) return [];
      const result = await (actor as any).get_allowed_principals();
      if (Array.isArray(result)) return result as AllowedPrincipalEntry[];
      if (result && "ok" in result) return result.ok as AllowedPrincipalEntry[];
      return [];
    },
    enabled: !!actor && !isFetching && !!canisterId,
  });
}

export function useAddAllowedPrincipalToWorkspace() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, { canisterId: string; principal: string }>({
    mutationFn: async ({ canisterId, principal }) => {
      const actor = createActor(
        canisterId,
        async () => new Uint8Array(),
        async () => ExternalBlob.fromBytes(new Uint8Array()),
      );
      const p = Principal.fromText(principal);
      const result = await (actor as any).add_allowed_principal(p);
      if (result && "err" in result) throw new Error(result.err);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["workspaceAllowedPrincipals", variables.canisterId],
      });
    },
  });
}

export function useDeployClientWorkspace() {
  const { actor } = useActor(createFactoryActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      companyName,
      complianceProfile,
      ownerPrincipal,
    }: {
      companyName: string;
      complianceProfile: ComplianceProfile;
      ownerPrincipal: Principal;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deploy_client_workspace(
        companyName,
        complianceProfile,
        ownerPrincipal,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["factory"] });
    },
  });
}
