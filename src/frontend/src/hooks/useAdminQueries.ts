import { createActor } from "@/backend";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type CandidRole =
  | { Org_Admin: null }
  | { Standard_User: null }
  | { Guest: null };
// get_user returns ?User; for an org admin, User.role = { Org_Admin: null }
// Example: { principal: ..., name: "Alice", email: "alice@co.com", role: { Org_Admin: null }, department: "IT", status: { active: null }, created_at: 1718000000000n, updated_at: 1718000000000n }
export function isOrgAdmin(role: CandidRole | undefined | null): boolean {
  return !!role && "Org_Admin" in role;
}

export interface OrgUser {
  id: string;
  fullName: string;
  email: string;
  department: string;
  phone: string;
  role: CandidRole;
  status: "active" | "suspended";
  principal?: string;
}

export interface AuditEvent {
  action: string;
  principal: string;
  target: string;
  timestamp: number;
  beforeValue?: string;
  afterValue?: string;
}

export interface AllowedPrincipalEntry {
  principal: Principal;
  added_by: Principal;
  added_at: bigint;
}

export function useSignIn() {
  const { actor, isFetching } = useActor(createActor);
  const { identity } = useInternetIdentity();
  const principal = identity?.getPrincipal();

  return useQuery({
    queryKey: ["signIn"],
    queryFn: async () => {
      if (!actor || !principal) return null;
      const result = await (actor as any).sign_in();
      if (result && "err" in result) {
        throw new Error(result.err);
      }
      return result;
    },
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    gcTime: Number.POSITIVE_INFINITY,
    retry: false,
    enabled: !!actor && !isFetching && !!principal,
  });
}

export function useCurrentUser() {
  const { actor, isFetching } = useActor(createActor);
  const { identity } = useInternetIdentity();
  const principal = identity?.getPrincipal();
  const principalText = principal?.toText() ?? "";
  const { isSuccess: signInSucceeded } = useSignIn();

  return useQuery({
    queryKey: ["currentUser", principalText],
    queryFn: async () => {
      if (!actor || !principal) return null;
      const result = await (actor as any).get_user(principal);
      if (Array.isArray(result)) return result[0] ?? null;
      if (result && "ok" in result) return result.ok;
      return result ?? null;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!actor && !isFetching && !!principal && signInSucceeded,
  });
}

export function useOrgUsers() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<OrgUser[]>({
    queryKey: ["admin", "users"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as any).list_org_users();
      if (Array.isArray(result)) return result as OrgUser[];
      if (result && "ok" in result) return result.ok as OrgUser[];
      return [];
    },
    enabled: !!actor && !isFetching,
  });
}

export function useInviteUser() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<
    void,
    Error,
    {
      fullName: string;
      email: string;
      department: string;
      phone: string;
      role: CandidRole;
    }
  >({
    mutationFn: async (payload) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).invite_user(payload);
      if (result && "err" in result) throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

export function useUpdateUserRole() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<void, Error, { userId: string; role: CandidRole }>({
    mutationFn: async ({ userId, role }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).update_user_role(userId, role);
      if (result && "err" in result) throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "audit"] });
    },
  });
}

export function useSuspendUser() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<void, Error, { userId: string; suspend: boolean }>({
    mutationFn: async ({ userId, suspend }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).suspend_user(userId, suspend);
      if (result && "err" in result) throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "audit"] });
    },
  });
}

export function useAllowedPrincipals() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<AllowedPrincipalEntry[]>({
    queryKey: ["allowedPrincipals"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as any).get_allowed_principals();
      if (Array.isArray(result)) return result as AllowedPrincipalEntry[];
      if (result && "ok" in result) return result.ok as AllowedPrincipalEntry[];
      return [];
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddAllowedPrincipal() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (principalId: string) => {
      if (!actor) throw new Error("Actor not available");
      const p = Principal.fromText(principalId);
      const result = await (actor as any).add_allowed_principal(p);
      if (result && "err" in result) throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allowedPrincipals"] });
    },
  });
}

export function useAuditEvents() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<AuditEvent[]>({
    queryKey: ["admin", "audit"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as any).get_audit_events();
      if (Array.isArray(result)) return result as AuditEvent[];
      if (result && "ok" in result) return result.ok as AuditEvent[];
      return [];
    },
    enabled: !!actor && !isFetching,
  });
}
