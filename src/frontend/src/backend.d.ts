import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface OrgUser {
    title: string;
    principal: Principal;
    role: Role;
    created_at: bigint;
    email: string;
    compliance_profile: string;
    invited_by: Principal;
    is_active: boolean;
    department: string;
    full_name: string;
}
export interface WorkspaceCost {
    memory_size?: bigint;
    canister_id: Principal;
    company_name: string;
    created_at: bigint;
    cycles?: bigint;
    compliance_profile: ComplianceProfile;
    owner_principal: Principal;
}
export interface WorkspaceRecord {
    canister_id: Principal;
    company_name: string;
    created_at: bigint;
    compliance_profile: ComplianceProfile;
    owner_principal: Principal;
}
export interface AuditRecord {
    canister_id: Principal;
    company_name: string;
    created_at: bigint;
    compliance_profile: ComplianceProfile;
    owner_principal: Principal;
}
export enum ComplianceProfile {
    High_Security_Standard = "High_Security_Standard",
    ABA_Legal = "ABA_Legal",
    HIPAA_Medical = "HIPAA_Medical"
}
export enum Role {
    Guest = "Guest",
    Standard_User = "Standard_User",
    Org_Admin = "Org_Admin"
}
export interface backendInterface {
    deploy_client_workspace(company_name: string, compliance_profile: ComplianceProfile, owner_principal: Principal): Promise<{
        __kind__: "ok";
        ok: WorkspaceRecord;
    } | {
        __kind__: "err";
        err: string;
    }>;
    get_audit_log(): Promise<Array<AuditRecord>>;
    get_business_users(owner: Principal): Promise<{
        __kind__: "ok";
        ok: Array<OrgUser>;
    } | {
        __kind__: "err";
        err: string;
    }>;
    get_workspace(owner: Principal): Promise<WorkspaceRecord | null>;
    get_workspace_costs(): Promise<Array<WorkspaceCost>>;
    is_platform_admin(): Promise<boolean>;
    list_workspaces(): Promise<Array<WorkspaceRecord>>;
    register_factory_with_workspace(owner: Principal): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    set_admin(new_admin: Principal): Promise<void>;
    set_business_user_role(owner: Principal, target_principal: Principal, new_role: Role): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
}
