import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Result "mo:core/Result";

actor Main {

  // ── Types ────────────────────────────────────────────────────────────────
  public type ComplianceProfile = {
    #HIPAA_Medical;
    #ABA_Legal;
    #High_Security_Standard;
  };

  public type WorkspaceRecord = {
    canister_id : Principal;
    owner_principal : Principal;
    company_name : Text;
    compliance_profile : ComplianceProfile;
    created_at : Int;
  };

  public type AuditRecord = {
    canister_id : Principal;
    owner_principal : Principal;
    company_name : Text;
    compliance_profile : ComplianceProfile;
    created_at : Int;
  };

  // Mirrors workspace.mo's Role type so this canister can call into tenant
  // workspaces. Must stay in sync with workspace.mo's definition.
  public type Role = {
    #Org_Admin;
    #Standard_User;
    #Guest;
  };

  // Mirrors workspace.mo's OrgUser type so list_org_users() results decode
  // correctly here. Must stay in sync with workspace.mo's definition.
  public type OrgUser = {
    principal : Principal;
    full_name : Text;
    email : Text;
    role : Role;
    department : Text;
    title : Text;
    compliance_profile : Text;
    is_active : Bool;
    created_at : Int;
    invited_by : Principal;
  };

  // A WorkspaceRecord plus a live (or unavailable) cycles/memory reading.
  public type WorkspaceCost = {
    canister_id : Principal;
    owner_principal : Principal;
    company_name : Text;
    compliance_profile : ComplianceProfile;
    created_at : Int;
    cycles : ?Nat;
    memory_size : ?Nat;
  };

  // ICP management canister inline types (matching aaaaa-aa.did)
  type CanisterSettings = {
    controllers : ?[Principal];
    compute_allocation : ?Nat;
    memory_allocation : ?Nat;
    freezing_threshold : ?Nat;
    reserved_cycles_limit : ?Nat;
    log_visibility : ?{ #controllers; #public_; #allowed_viewers : [Principal] };
    wasm_memory_limit : ?Nat;
    wasm_memory_threshold : ?Nat;
  };

  type CreateCanisterArgs = {
    settings : ?CanisterSettings;
    sender_canister_version : ?Nat64;
  };

  type CreateCanisterResult = {
    canister_id : Principal;
  };

  type UpdateSettingsArgs = {
    canister_id : Principal;
    settings : CanisterSettings;
    sender_canister_version : ?Nat64;
  };

  type CanisterStatusArgs = {
    canister_id : Principal;
  };

  // We only declare the fields we actually use. Candid record decoding
  // tolerates the real management canister returning additional fields
  // beyond what's listed here.
  type CanisterStatusResult = {
    status : { #running; #stopped; #stopping };
    memory_size : Nat;
    cycles : Nat;
    settings : CanisterSettings;
    module_hash : ?[Nat8];
  };

  type IC = actor {
    create_canister : (CreateCanisterArgs) -> async (CreateCanisterResult);
    update_settings : (UpdateSettingsArgs) -> async ();
    canister_status : (CanisterStatusArgs) -> async (CanisterStatusResult);
  };

  // Interface into each tenant's workspace canister — only the methods this
  // factory needs to call are declared here. These must match the real
  // signatures in workspace.mo.
  type WorkspaceCanister = actor {
    list_org_users : shared query () -> async [OrgUser];
    set_factory_principal : shared (Principal) -> async { #ok; #err : Text };
    set_user_role_by_platform : shared (Principal, Role) -> async { #ok; #err : Text };
    set_owner_principal : shared (Principal) -> async ();
    sign_in : shared () -> async Result.Result<(), Text>;
    add_allowed_principal : shared (Principal) -> async Result.Result<(), Text>;
    get_allowed_principals : shared query () -> async [{ principal : Principal; added_by : Principal; added_at : Int }];
  };

  // ── Stable state (initialized by migration chain) ─────────────────────────
  var admin_principal : ?Principal;
  var workspaces : Map.Map<Principal, WorkspaceRecord>;
  var audit_log : List.List<AuditRecord>;

  // ── Internal helpers ─────────────────────────────────────────────────────

  transient let ic : IC = actor ("aaaaa-aa");

  func requireAdmin(caller : Principal) {
    switch (admin_principal) {
      case (null) {
        Runtime.trap("Access denied: admin principal not yet set");
      };
      case (?admin) {
        if (not Principal.equal(caller, admin)) {
          Runtime.trap("Access denied: caller is not the platform admin");
        };
      };
    };
  };

  // ── Bootstrap ─────────────────────────────────────────────────────────────

  public shared ({ caller }) func set_admin(new_admin : Principal) : async () {
    switch (admin_principal) {
      case (null) {
        admin_principal := ?new_admin;
      };
      case (?current) {
        if (not Principal.equal(caller, current)) {
          Runtime.trap("Access denied: only the current admin can transfer admin rights");
        };
        admin_principal := ?new_admin;
      };
    };
  };

  // ── Core factory function ─────────────────────────────────────────────────

  public shared ({ caller }) func deploy_client_workspace(
    company_name : Text,
    compliance_profile : ComplianceProfile,
    owner_principal : Principal,
  ) : async { #ok : WorkspaceRecord; #err : Text } {
    requireAdmin(caller);

    let createResult = try {
      await ic.create_canister({
        settings = null;
        sender_canister_version = null;
      });
    } catch (e) {
      return #err("Failed to create canister: " # e.message());
    };

    let new_canister_id = createResult.canister_id;

    // Owner, platform admin, AND this factory canister are all controllers.
    // The factory needs controller access so get_workspace_costs() can read
    // cycle/memory usage via canister_status.
    let controllers_list : [Principal] = switch (admin_principal) {
      case (?admin) { [owner_principal, admin, Principal.fromActor(Main)] };
      case null { [owner_principal, Principal.fromActor(Main)] };
    };

    try {
      await ic.update_settings({
        canister_id = new_canister_id;
        settings = {
          controllers = ?controllers_list;
          compute_allocation = null;
          memory_allocation = null;
          freezing_threshold = null;
          reserved_cycles_limit = null;
          log_visibility = null;
          wasm_memory_limit = null;
          wasm_memory_threshold = null;
        };
        sender_canister_version = null;
      });
    } catch (e) {
      return #err("Canister created (" # new_canister_id.toText() # ") but failed to set controller: " # e.message());
    };

    let now = Time.now();
    let record : WorkspaceRecord = {
      canister_id = new_canister_id;
      owner_principal;
      company_name;
      compliance_profile;
      created_at = now;
    };

    workspaces.add(owner_principal, record);

    audit_log.add({
      canister_id = new_canister_id;
      owner_principal;
      company_name;
      compliance_profile;
      created_at = now;
    });

    // Wire the new workspace: tell it the factory principal (for cost tracking
    // and cross-canister role changes) and set the owner principal so the
    // first sign-in by the owner is automatically promoted to Org_Admin.
    let newWorkspace : WorkspaceCanister = actor (new_canister_id.toText());
    try {
      ignore await newWorkspace.set_factory_principal(Principal.fromActor(Main));
    } catch (_e) {
      // Non-fatal: workspace is created; factory registration can be retried
      // via register_factory_with_workspace.
    };
    try {
      await newWorkspace.set_owner_principal(owner_principal);
    } catch (_e) {
      // Non-fatal: owner auto-promotion can be set up manually if this fails.
    };

    #ok(record);
  };

  // ── Public queries ─────────────────────────────────────────────────────────

  public query func get_workspace(owner : Principal) : async ?WorkspaceRecord {
    workspaces.get(owner);
  };

  public shared query ({ caller }) func is_platform_admin() : async Bool {
    switch (admin_principal) {
      case null { false };
      case (?admin) { Principal.equal(caller, admin) };
    };
  };

  // ── Admin-only queries ────────────────────────────────────────────────────

  public shared query ({ caller }) func get_audit_log() : async [AuditRecord] {
    requireAdmin(caller);
    audit_log.toArray();
  };

  public shared query ({ caller }) func list_workspaces() : async [WorkspaceRecord] {
    requireAdmin(caller);
    let vals = List.empty<WorkspaceRecord>();
    for ((_, record) in workspaces.entries()) {
      vals.add(record);
    };
    vals.toArray();
  };

  // ── Master admin: cost tracking ──────────────────────────────────────────

  // For every onboarded business, return its registry record plus a live
  // cycles/memory reading. If this factory isn't (yet) a controller of an
  // older canister, cycles/memory come back as null for that entry instead
  // of failing the whole call — see register_factory_with_workspace and the
  // setup notes for how to enable this on existing businesses.
  public shared ({ caller }) func get_workspace_costs() : async [WorkspaceCost] {
    requireAdmin(caller);
    let results = List.empty<WorkspaceCost>();
    for ((_, record) in workspaces.entries()) {
      var cycles : ?Nat = null;
      var memory_size : ?Nat = null;
      try {
        let status = await ic.canister_status({ canister_id = record.canister_id });
        cycles := ?status.cycles;
        memory_size := ?status.memory_size;
      } catch (_e) {
        // Not a controller yet, or the call failed — leave as null.
      };
      results.add({
        canister_id = record.canister_id;
        owner_principal = record.owner_principal;
        company_name = record.company_name;
        compliance_profile = record.compliance_profile;
        created_at = record.created_at;
        cycles;
        memory_size;
      });
    };
    results.toArray();
  };

  // ── Master admin: cross-canister business management ────────────────────

  // One-time per business: tells the workspace canister this factory's own
  // principal, so it can later trust set_user_role_by_platform calls from
  // here. Safe to call again if it previously failed (e.g. before code was
  // installed) — the workspace canister rejects a second call once it's set.
  public shared ({ caller }) func register_factory_with_workspace(owner : Principal) : async { #ok; #err : Text } {
    requireAdmin(caller);
    switch (workspaces.get(owner)) {
      case null { #err("Workspace not found") };
      case (?record) {
        let workspace_actor : WorkspaceCanister = actor (record.canister_id.toText());
        try {
          await workspace_actor.set_factory_principal(Principal.fromActor(Main));
        } catch (e) {
          #err("Failed to register: " # e.message());
        };
      };
    };
  };

  // Lists the staff of a given business by calling its workspace canister.
  public shared ({ caller }) func get_business_users(owner : Principal) : async { #ok : [OrgUser]; #err : Text } {
    requireAdmin(caller);
    switch (workspaces.get(owner)) {
      case null { #err("Workspace not found") };
      case (?record) {
        let workspace_actor : WorkspaceCanister = actor (record.canister_id.toText());
        try {
          let users = await workspace_actor.list_org_users();
          #ok(users);
        } catch (e) {
          #err("Failed to fetch users: " # e.message());
        };
      };
    };
  };

  // Promotes/demotes a user's role within a given business. Requires
  // register_factory_with_workspace to have been called for that business
  // first (otherwise the workspace canister rejects this with "Factory
  // principal not set").
  public shared ({ caller }) func set_business_user_role(owner : Principal, target_principal : Principal, new_role : Role) : async { #ok; #err : Text } {
    requireAdmin(caller);
    switch (workspaces.get(owner)) {
      case null { #err("Workspace not found") };
      case (?record) {
        let workspace_actor : WorkspaceCanister = actor (record.canister_id.toText());
        try {
          await workspace_actor.set_user_role_by_platform(target_principal, new_role);
        } catch (e) {
          #err("Failed to set role: " # e.message());
        };
      };
    };
  };

};

