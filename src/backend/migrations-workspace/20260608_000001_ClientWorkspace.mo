import Map "mo:core/Map";
import List "mo:core/List";

// Migration for the workspace.mo canister (separate actor, independent chain).
// OldActor = {} because this is the first migration for the workspace canister.
module {

  // ── Types inlined (migration files are self-contained) ───────────────────

  type ComplianceProfile = {
    #HIPAA_Medical;
    #ABA_Legal;
    #High_Security_Standard;
  };

  type Company = {
    name : Text;
    compliance_profile : ComplianceProfile;
    created_at : Int;
  };

  type UserRole = {
    #Org_Admin;
    #Standard_User;
  };

  type UserStatus = {
    #Invited;
    #Active;
    #Suspended;
  };

  type User = {
    id : Principal;
    name : Text;
    email : Text;
    department : Text;
    phone : Text;
    role : UserRole;
    status : UserStatus;
    ii_anchor : ?Nat64;
    created_at : Int;
    updated_at : Int;
  };

  type AuditEvent = {
    id : Nat;
    principal : Principal;
    action : Text;
    resource_id : Text;
    timestamp : Int;
    before_value : ?Text;
    after_value : ?Text;
  };

  // ── Migration chain ───────────────────────────────────────────────────────

  // First migration for the workspace canister — OldActor is empty.
  type OldActor = {};

  // NewActor must enumerate every stable field declared in workspace.mo.
  type NewActor = {
    var workspace_company : ?Company;
    workspace_users : Map.Map<Principal, User>;
    workspace_audit_log : List.List<AuditEvent>;
    var workspace_next_audit_id : Nat;
  };

  public func migration(_ : OldActor) : NewActor {
    {
      var workspace_company = null;
      workspace_users = Map.empty<Principal, User>();
      workspace_audit_log = List.empty<AuditEvent>();
      var workspace_next_audit_id = 0;
    };
  };
};
