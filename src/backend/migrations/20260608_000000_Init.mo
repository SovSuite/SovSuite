import Map "mo:core/Map";
import List "mo:core/List";

module {
  type ComplianceProfile = {
    #HIPAA_Medical;
    #ABA_Legal;
    #High_Security_Standard;
  };

  type WorkspaceRecord = {
    canister_id : Principal;
    owner_principal : Principal;
    company_name : Text;
    compliance_profile : ComplianceProfile;
    created_at : Int;
  };

  type AuditRecord = {
    canister_id : Principal;
    owner_principal : Principal;
    company_name : Text;
    compliance_profile : ComplianceProfile;
    created_at : Int;
  };

  type OldActor = {};

  type NewActor = {
    var admin_principal : ?Principal;
    workspaces : Map.Map<Principal, WorkspaceRecord>;
    audit_log : List.List<AuditRecord>;
  };

  public func migration(_ : OldActor) : NewActor {
    {
      var admin_principal = null;
      workspaces = Map.empty<Principal, WorkspaceRecord>();
      audit_log = List.empty<AuditRecord>();
    };
  };
};
