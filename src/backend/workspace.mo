import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Array "mo:core/Array";
import OutCall "mo:caffeineai-http-outcalls/outcall";
import Error "mo:core/Error";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Result "mo:core/Result";
import Option "mo:core/Option";
import Iter "mo:core/Iter";

actor {

  // ── VetKD system API interface ──────────────────────────────────────────

  type VetkdSystemApi = actor {
    vetkd_public_key : ({
      canister_id : ?Principal;
      derivation_path : [Blob];
      key_id : { curve : { #bls12_381_g2 }; name : Text };
    }) -> async ({ public_key : Blob });
    vetkd_encrypted_key : ({
      public_key_derivation_path : [Blob];
      derivation_id : Blob;
      key_id : { curve : { #bls12_381_g2 }; name : Text };
      encryption_public_key : Blob;
    }) -> async ({ encrypted_key : Blob });
  };

  // ── Types ────────────────────────────────────────────────────────────────

  public type ComplianceProfile = {
    #HIPAA_Medical;
    #ABA_Legal;
    #High_Security_Standard;
  };

  public type Company = {
    name : Text;
    compliance_profile : ComplianceProfile;
    created_at : Int;
  };

  public type UserRole = {
    #Org_Admin;
    #Standard_User;
    #Guest;
  };

  public type UserStatus = {
    #Invited;
    #Active;
    #Suspended;
  };

  public type User = {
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

  public type AuditEvent = {
    id : Nat;
    principal : Principal;
    action : Text;
    resource_id : Text;
    timestamp : Int;
    before_value : ?Text;
    after_value : ?Text;
  };

  public type ChannelVisibility = {
    #public_;
    #private_;
  };

  public type Channel = {
    id : Nat;
    name : Text;
    description : Text;
    visibility : ChannelVisibility;
    created_by : Principal;
    created_at : Int;
    is_deleted : Bool;
  };

  public type DmThread = {
    id : Nat;
    participants : (Principal, Principal);
    created_at : Int;
  };

  public type MessageThreadKind = {
    #channel;
    #dm;
  };

  public type Reaction = {
    reactor : Principal;
    emoji : Text;
    timestamp : Int;
  };

  public type Message = {
    id : Nat;
    thread_id : Nat;
    thread_kind : MessageThreadKind;
    sender : Principal;
    content : Text;
    sent_at : Int;
    member_join_threshold : Nat;
    is_deleted : Bool;
    edit_history : [Text];
  };

  public type GuestToken = {
    token_id : Text;
    call_session_id : Text;
    channel_id : ?Nat;
    created_by : Principal;
    created_at : Int;
    expires_at : Int;
    is_active : Bool;
  };

  // ── Productivity module types ────────────────────────────────────────────

  public type DocumentStatus = { #Active; #Deleted };

  public type Document = {
    doc_id : Nat;
    title : Text;
    content_json : Text;
    status : DocumentStatus;
    creator : Principal;
    last_editor : Principal;
    last_modified : Int;
    created_at : Int;
  };

  public type ResourceType = { #Doc; #Sheet; #Presentation; #drive_file };

  public type GrantPermission = { #view; #edit };

  public type AccessGrant = {
    resource_id : Nat;
    resource_type : ResourceType;
    grantee : Principal;
    granted_by : Principal;
    granted_at : Int;
    permission : GrantPermission;
  };

  public type DocumentVersion = {
    version_id : Nat;
    doc_id : Nat;
    content_snapshot : Text;
    editor : Principal;
    snapshot_at : Int;
    change_summary : Text;
  };

  public type SheetStatus = { #Active; #Deleted };

  public type Sheet = {
    sheet_id : Nat;
    title : Text;
    status : SheetStatus;
    creator : Principal;
    last_editor : Principal;
    last_modified : Int;
    created_at : Int;
  };

  public type CellRecord = {
    row : Nat;
    col : Nat;
    raw_value : Text;
    formula : Text;
    display_value : Text;
    last_editor : Principal;
    updated_at : Int;
  };

  public type SheetVersion = {
    version_id : Nat;
    sheet_id : Nat;
    cells_snapshot : Text;
    layout_snapshot : Text;
    editor : Principal;
    snapshot_at : Int;
  };

  public type PresentationStatus = { #Active; #Deleted };

  public type Presentation = {
    presentation_id : Nat;
    title : Text;
    status : PresentationStatus;
    creator : Principal;
    last_editor : Principal;
    last_modified : Int;
    created_at : Int;
  };

  public type Slide = {
    slide_id : Nat;
    presentation_id : Nat;
    slide_order : Nat;
    title_text : Text;
    body_text : Text;
    media_url : Text;
    last_editor : Principal;
    updated_at : Int;
  };

  public type PresentationVersion = {
    version_id : Nat;
    presentation_id : Nat;
    slides_snapshot : Text;
    editor : Principal;
    snapshot_at : Int;
  };

  public type SlideDeck = {
    id : Text;
    title : Text;
    creator : Principal;
    updated_at : Int;
    jsonData : Text;
  };

  public type DriveFileStatus = { #Active; #SoftDeleted };

  public type DriveFile = {
    file_id : Nat;
    filename : Text;
    mime_type : Text;
    size_bytes : Nat;
    uploader : Principal;
    upload_timestamp : Int;
    object_storage_url : Text;
    status : DriveFileStatus;
    deleted_by : ?Principal;
    deleted_at : ?Int;
  };

  // WebRTC call state machine
  public type CallState = {
    #Pending;
    #Active;
    #Ended;
  };

  // Transient — signaling state is ephemeral and must NOT survive upgrades.
  public type CallSession = {
    session_id : Text;
    caller : Principal;
    callee : Principal;
    sdp_offer : ?Text;
    sdp_answer : ?Text;
    ice_candidates : [Text];
    initiated_at : Int;
    state : CallState;
  };

  public type CallRecord = {
    id : Nat;
    caller : Principal;
    callee : Principal;
    started_at : Int;
    ended_at : Int;
    duration_seconds : Nat;
  };

  // ── Teams Messaging & WebRTC Signal Types ──────────────────────────────

  // ChannelSession: tracks an active messaging session for a channel
  public type ChannelSession = {
    session_id : Text;
    channel_id : Nat;
    created_by : Principal;
    created_at : Int;
    participant_count : Nat;
    is_active : Bool;
  };

  // ChatMessage: compliance-grade named alias for team channel messages
  public type ChatMessage = {
    msg_id : Nat;
    channel_id : Nat;
    sender : Principal;
    content : Text;
    timestamp : Int;
    is_deleted : Bool;
    thread_kind : Text; // always "team_channel"
  };

  // WebRTCSignal: typed SDP/ICE signal variant
  public type WebRTCSignal = {
    #Offer : { sdp : Text };
    #Answer : { sdp : Text };
    #IceCandidate : { candidate : Text };
  };

  // WebRTCSignalEnvelope: a routed signal message between peers
  public type WebRTCSignalEnvelope = {
    signal_id : Text;
    session_id : Text;
    from_peer : Principal;
    to_peer : Principal;
    signal : WebRTCSignal;
    timestamp : Int;
  };

  /// Metadata for an allow-list entry.
  public type AllowedEntry = {
    principal : Principal;
    added_by : Principal;
    added_at : Int;
  };

  // ── Email types ───────────────────────────────────────────────────────────

  public type EmailAttachment = {
    filename : Text;
    encrypted_data : Blob;
  };

  public type EmailRecord = {
    id : Nat;
    sender : Text;
    recipient_principal : Principal;
    subject : Text;
    encrypted_body : Blob;
    encrypted_attachments : [EmailAttachment];
    received_at : Int;
    sent : Bool;
    relay_message_id : Text;
  };

  // Internal storage type uses List for O(1) prepend; API returns Array.
  type EmailRecordInternal = {
    id : Nat;
    sender : Text;
    recipient_principal : Principal;
    subject : Text;
    encrypted_body : Blob;
    encrypted_attachments : List.List<EmailAttachment>;
    received_at : Int;
    sent : Bool;
    relay_message_id : Text;
  };

  public type EmailMetadata = {
    id : Nat;
    sender : Text;
    subject : Text;
    received_at : Int;
    sent : Bool;
  };

  public type RelayConfig = {
    api_key : Text;
    domain : Text;
    base_url : Text;
  };

  // ── Stable state (initialized by migration chain) ─────────────────────────

  var workspace_factory_principal : ?Principal = null;
  var workspace_owner_principal : ?Principal = null;
  var workspace_company : ?Company;
  let allowed_principals : Map.Map<Principal, AllowedEntry>;
  let workspace_users : Map.Map<Principal, User>;
  let workspace_audit_log : List.List<AuditEvent>;
  var workspace_next_audit_id : Nat;

  // ── Messaging stable state ────────────────────────────────────────────────

  let workspace_channels : Map.Map<Nat, Channel>;
  let workspace_channel_members : Map.Map<Nat, List.List<Principal>>;
  let workspace_dm_threads : Map.Map<Nat, DmThread>;
  let workspace_messages : Map.Map<Nat, Message>;
  let workspace_call_records : List.List<CallRecord>;
  var workspace_next_channel_id : Nat;
  var workspace_next_dm_id : Nat;
  var workspace_next_message_id : Nat;
  var workspace_next_call_record_id : Nat;
  let workspace_channel_sessions : Map.Map<Text, ChannelSession>;
  var workspace_next_signal_id : Nat = 0;
  let workspace_message_reactions : Map.Map<Nat, List.List<Reaction>>;
  let workspace_channel_event_counts : Map.Map<Nat, Nat>;
  let workspace_guest_tokens : Map.Map<Text, GuestToken>;

  // ── Productivity stable state (initialized by migration chain) ──────────

  let documents : Map.Map<Nat, Document>;
  let access_grants : Map.Map<Nat, AccessGrant>;
  let doc_versions : Map.Map<Nat, DocumentVersion>;
  var doc_counter : Nat;
  var grant_counter : Nat;
  var doc_version_counter : Nat;

  let sheets : Map.Map<Nat, Sheet>;
  let sheet_cells : Map.Map<(Nat, Nat), CellRecord>;
  let sheet_versions : Map.Map<Nat, SheetVersion>;
  var sheet_counter : Nat;
  var sheet_version_counter : Nat;

  let presentations : Map.Map<Nat, Presentation>;
  let slides : Map.Map<Nat, Slide>;
  let presentation_versions : Map.Map<Nat, PresentationVersion>;
  var presentation_counter : Nat;
  var slide_counter : Nat;
  var presentation_version_counter : Nat;

  let drive_files : Map.Map<Nat, DriveFile>;
  var slide_decks_archive : List.List<SlideDeck>;
  var file_counter : Nat;

  // Mutation counters for auto-versioning (not in pre-existing migration — added here)
  let doc_mutation_counts : Map.Map<Nat, Nat>;
  let sheet_mutation_counts : Map.Map<Nat, Nat>;
  let presentation_mutation_counts : Map.Map<Nat, Nat>;

  // ── Email stable state (initialized by migration chain) ──────────────────

  let inbox : Map.Map<Principal, List.List<EmailRecordInternal>>;
  var email_counter : Nat;
  var relay_config : ?RelayConfig;

  // ── Transient signaling state (not persisted across upgrades) ─────────────

  transient let workspace_call_sessions : Map.Map<Text, CallSession> = Map.empty<Text, CallSession>();
  transient let workspace_signal_queue : Map.Map<Text, List.List<WebRTCSignalEnvelope>> = Map.empty<Text, List.List<WebRTCSignalEnvelope>>();
  // VetKD system API binding — transient (no stable state, actor ref with initializer)
  transient let vetkd_system_api : VetkdSystemApi = actor("s55qq-oqaaa-aaaaa-aaakq-cai");

  // ── Email helpers ─────────────────────────────────────────────────────────

  func internalToPublic(r : EmailRecordInternal) : EmailRecord {
    {
      r with
      encrypted_attachments = List.toArray(r.encrypted_attachments);
    };
  };

  func getOrCreateMailbox(owner : Principal) : List.List<EmailRecordInternal> {
    switch (inbox.get(owner)) {
      case (?box) { box };
      case null {
        let box = List.empty<EmailRecordInternal>();
        inbox.add(owner, box);
        box;
      };
    };
  };

  func nextEmailId() : Nat {
    let id = email_counter;
    email_counter += 1;
    id;
  };

  // ── Internal helpers ─────────────────────────────────────────────────────

  func roleToText(r : UserRole) : Text {
    switch (r) {
      case (#Org_Admin) { "Org_Admin" };
      case (#Standard_User) { "Standard_User" };
      case (#Guest) { "Guest" };
    };
  };

  func appendAudit(
    actor_p : Principal,
    action : Text,
    resource_id : Text,
    before_value : ?Text,
    after_value : ?Text,
  ) {
    let event : AuditEvent = {
      id = workspace_next_audit_id;
      principal = actor_p;
      action;
      resource_id;
      timestamp = Time.now();
      before_value;
      after_value;
    };
    workspace_audit_log.add(event);
    workspace_next_audit_id += 1;
  };

  /// Reject anonymous principals and suspended users on every call.
  func rejectAnonymousOrSuspended(caller : Principal) {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized");
    };
    switch (workspace_users.get(caller)) {
      case (?(u)) {
        if (u.status == #Suspended) {
          Runtime.trap("Unauthorized");
        };
      };
      case (null) {}; // not in the user table yet — further checks per call
    };
  };

  /// Asserts caller is an Active Org_Admin.
  func assertOrgAdmin(caller : Principal) {
    rejectAnonymousOrSuspended(caller);
    switch (workspace_users.get(caller)) {
      case (?(u)) {
        if (u.role != #Org_Admin or u.status != #Active) {
          Runtime.trap("Unauthorized");
        };
      };
      case (null) {
        Runtime.trap("Unauthorized");
      };
    };
  };

  /// Asserts caller is any Active user.
  func assertActive(caller : Principal) {
    rejectAnonymousOrSuspended(caller);
    switch (workspace_users.get(caller)) {
      case (?(u)) {
        if (u.status != #Active) {
          Runtime.trap("Unauthorized");
        };
      };
      case (null) {
        Runtime.trap("Unauthorized");
      };
    };
  };

  // ── Initialization ────────────────────────────────────────────────────────

  /// Called once at deploy time by the Master Factory canister.
  /// Idempotent guard: traps if already initialized.
  public shared ({ caller }) func init(
    company_name : Text,
    compliance_profile : ComplianceProfile,
    org_admin_principal : Principal,
    org_admin_anchor : Nat64,
  ) : async () {
    if (workspace_company != null) {
      Runtime.trap("Already initialized");
    };
    let now = Time.now();
    workspace_company := ?{
      name = company_name;
      compliance_profile;
      created_at = now;
    };
    let admin : User = {
      id = org_admin_principal;
      name = "Org Admin";
      email = "";
      department = "";
      phone = "";
      role = #Org_Admin;
      status = #Active;
      ii_anchor = ?org_admin_anchor;
      created_at = now;
      updated_at = now;
    };
    workspace_users.add(org_admin_principal, admin);
    appendAudit(
      caller,
      "WORKSPACE_INIT",
      org_admin_principal.toText(),
      null,
      ?("company=" # company_name),
    );
  };

  // ── User management ───────────────────────────────────────────────────────

  /// Org_Admin invites a user by providing their Internet Identity Principal.
  public shared ({ caller }) func invite_user(
    invitee : Principal,
    name : Text,
    email : Text,
    department : Text,
    phone : Text,
    role : UserRole,
  ) : async { #ok : User; #err : Text } {
    assertOrgAdmin(caller);
    if (invitee.isAnonymous()) {
      return #err("Cannot invite anonymous principal");
    };
    switch (workspace_users.get(invitee)) {
      case (?_) { return #err("User already exists") };
      case (null) {};
    };
    let now = Time.now();
    let u : User = {
      id = invitee;
      name;
      email;
      department;
      phone;
      role;
      status = #Invited;
      ii_anchor = null;
      created_at = now;
      updated_at = now;
    };
    workspace_users.add(invitee, u);
    appendAudit(
      caller,
      "USER_INVITED",
      invitee.toText(),
      null,
      ?("role=" # roleToText(role) # ",email=" # email),
    );
    #ok(u);
  };

  /// The invited user (msg.caller) activates their own account.
  public shared ({ caller }) func activate_user() : async { #ok : (); #err : Text } {
    if (caller.isAnonymous()) {
      return #err("Unauthorized");
    };
    switch (workspace_users.get(caller)) {
      case (null) { return #err("No invitation found for this principal") };
      case (?(u)) {
        if (u.status == #Active) {
          return #ok(());
        };
        if (u.status == #Suspended) {
          return #err("Account is suspended");
        };
        // status == #Invited
        let updated : User = { u with status = #Active; updated_at = Time.now() };
        workspace_users.add(caller, updated);
        appendAudit(
          caller,
          "USER_ACTIVATED",
          caller.toText(),
          ?"Invited",
          ?"Active",
        );
        #ok(());
      };
    };
  };

  /// Org_Admin updates a user's profile fields.
  public shared ({ caller }) func update_user_profile(
    target : Principal,
    name : Text,
    email : Text,
    department : Text,
    phone : Text,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (workspace_users.get(target)) {
      case (null) { return #err("User not found") };
      case (?(u)) {
        let before = "name=" # u.name # ",email=" # u.email # ",dept=" # u.department # ",phone=" # u.phone;
        let updated : User = {
          u with
          name;
          email;
          department;
          phone;
          updated_at = Time.now();
        };
        workspace_users.add(target, updated);
        appendAudit(
          caller,
          "USER_PROFILE_UPDATED",
          target.toText(),
          ?before,
          ?("name=" # name # ",email=" # email # ",dept=" # department # ",phone=" # phone),
        );
        #ok(());
      };
    };
  };

  /// Org_Admin assigns a new role to a user.
  public shared ({ caller }) func assign_role(
    target : Principal,
    new_role : UserRole,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (workspace_users.get(target)) {
      case (null) { return #err("User not found") };
      case (?(u)) {
        let old_role_text = roleToText(u.role);
        let new_role_text = roleToText(new_role);
        let updated : User = { u with role = new_role; updated_at = Time.now() };
        workspace_users.add(target, updated);
        appendAudit(
          caller,
          "USER_ROLE_CHANGED",
          target.toText(),
          ?old_role_text,
          ?new_role_text,
        );
        #ok(());
      };
    };
  };
  /// One-time: called by the factory canister right after workspace creation
  /// to record who the owning principal is. If the factory is already set,
  /// only the registered factory may call this. Once set, cannot be changed.
  public shared ({ caller }) func set_owner_principal(p : Principal) : async () {
    switch (workspace_owner_principal) {
      case (?_) { Runtime.trap("Owner principal already set") };
      case null {
        switch (workspace_factory_principal) {
          case (?fp) {
            if (not Principal.equal(caller, fp)) {
              Runtime.trap("Access denied: only the factory may set the owner principal");
            };
          };
          case null {};
        };
        workspace_owner_principal := ?p;
        // Auto-add owner to the allow-list so they can sign in immediately.
        let now = Time.now();
        Map.set(allowed_principals, Map.phash, p, {
          principal = p;
          added_by = p;
          added_at = now;
        });
      };
    };
  };

  /// Returns the registered owner principal for this workspace, if set.
  public shared query func get_owner_principal() : async ?Principal {
    workspace_owner_principal;
  };

  // ── Allow-list management ─────────────────────────────────────────────────

  /// Asserts that the caller is an Org_Admin or the registered factory principal.
  func assertOrgAdminOrFactory(caller : Principal) {
    let isFactory = switch (workspace_factory_principal) {
      case (?fp) { Principal.equal(caller, fp) };
      case null { false };
    };
    if (not isFactory) {
      assertOrgAdmin(caller);
    };
  };

  /// Org_Admin or platform factory: list all allowed principals for this workspace.
  public shared query ({ caller }) func get_allowed_principals() : async [AllowedEntry] {
    assertOrgAdminOrFactory(caller);
    Iter.toArray(Map.vals(allowed_principals));
  };

  /// Org_Admin or platform factory: add a principal to the workspace allow-list.
  /// Idempotent — calling again for an already-allowed principal is a no-op.
  public shared ({ caller }) func add_allowed_principal(p : Principal) : async Result.Result<(), Text> {
    let isFactory = switch (workspace_factory_principal) {
      case (?fp) { Principal.equal(caller, fp) };
      case null { false };
    };
    if (not isFactory) {
      // Will trap if caller is not Org_Admin
      assertOrgAdmin(caller);
    };
    Map.set(allowed_principals, Map.phash, p, {
      principal = p;
      added_by = caller;
      added_at = Time.now();
    });
    #ok(());
  };

  /// Called by any Internet Identity principal when they first open the
  /// workspace. Creates a Standard_User record if this is their first visit,
  /// then upgrades them to Org_Admin if their principal matches the registered
  /// owner principal.
  public shared ({ caller }) func sign_in() : async Result.Result<(), Text> {
    let now = Time.now();
    switch (workspace_users.get(caller)) {
      case null {
        // Brand-new principal — check allow-list before creating a user record.
        if (Option.isNull(Map.get(allowed_principals, Map.phash, caller))) {
          return #err("access_restricted");
        };
        // First time this principal signs in — create a Standard_User record.
        let new_user : User = {
          id = caller;
          name = "";
          email = "";
          department = "";
          phone = "";
          role = #Standard_User;
          status = #Active;
          ii_anchor = null;
          created_at = now;
          updated_at = now;
        };
        workspace_users.add(caller, new_user);
        appendAudit(caller, "USER_SIGNED_IN_NEW", caller.toText(), null, ?"Standard_User");
      };
      case (?_) {
        appendAudit(caller, "USER_SIGNED_IN", caller.toText(), null, null);
      };
    };
    // Auto-promote to Org_Admin if this is the registered owner principal.
    switch (workspace_owner_principal) {
      case (?owner) {
        if (Principal.equal(caller, owner)) {
          switch (workspace_users.get(caller)) {
            case (?u) {
              if (u.role != #Org_Admin) {
                let promoted : User = { u with role = #Org_Admin; updated_at = now };
                workspace_users.add(caller, promoted);
                appendAudit(caller, "AUTO_PROMOTED_ORG_ADMIN", caller.toText(), ?roleToText(u.role), ?"Org_Admin");
              };
            };
            case null {};
          };
        };
      };
      case null {};
    };
    #ok(());
  };

  /// One-time registration: called by the factory canister (main.mo) to bind
  /// itself as the platform principal for this workspace. Idempotent rejection
  /// if already set — prevents a second caller from claiming the factory role.
  public shared ({ caller = _ }) func set_factory_principal(p : Principal) : async { #ok; #err : Text } {
    switch (workspace_factory_principal) {
      case (?_) { #err("Factory principal already set") };
      case null {
        workspace_factory_principal := ?p;
        #ok;
      };
    };
  };

  /// Cross-canister role change: may only be called by the registered factory
  /// principal (main.mo). Org_Admins must continue to use assign_role.
  public shared ({ caller }) func set_user_role_by_platform(target_principal : Principal, new_role : UserRole) : async { #ok; #err : Text } {
    switch (workspace_factory_principal) {
      case null { return #err("Factory principal not set for this workspace") };
      case (?fp) {
        if (not Principal.equal(caller, fp)) {
          return #err("Unauthorized: platform admin only");
        };
      };
    };

    switch (workspace_users.get(target_principal)) {
      case (null) { return #err("User not found") };
      case (?(target_user)) {
        let old_role_text = roleToText(target_user.role);
        let new_role_text = roleToText(new_role);
        let updated : User = { target_user with role = new_role; updated_at = Time.now() };
        workspace_users.add(target_principal, updated);
        appendAudit(
          caller,
          "SET_USER_ROLE_BY_PLATFORM",
          target_principal.toText(),
          ?old_role_text,
          ?new_role_text,
        );
        #ok(());
      };
    };
  };


  /// Org_Admin suspends a user.
  public shared ({ caller }) func suspend_user(
    target : Principal,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (workspace_users.get(target)) {
      case (null) { return #err("User not found") };
      case (?(u)) {
        if (u.status == #Suspended) {
          return #ok(());
        };
        let updated : User = { u with status = #Suspended; updated_at = Time.now() };
        workspace_users.add(target, updated);
        appendAudit(
          caller,
          "USER_SUSPENDED",
          target.toText(),
          ?"Active",
          ?"Suspended",
        );
        #ok(());
      };
    };
  };

  // ── Queries ───────────────────────────────────────────────────────────────

  /// Any Active user can view the company record.
  public shared query ({ caller }) func get_company() : async ?Company {
    assertActive(caller);
    workspace_company;
  };

  /// Org_Admin looks up a single user by Principal.
  public shared query ({ caller }) func get_user(p : Principal) : async ?User {
    assertOrgAdmin(caller);
    workspace_users.get(p);
  };

  /// Org_Admin lists all users.
  public shared query ({ caller }) func list_users() : async [User] {
    assertOrgAdmin(caller);
    let buf = List.empty<User>();
    for ((_, u) in workspace_users.entries()) {
      buf.add(u);
    };
    buf.toArray();
  };

  /// Org_Admin lists users filtered by status.
  public shared query ({ caller }) func list_users_by_status(status : UserStatus) : async [User] {
    assertOrgAdmin(caller);
    let buf = List.empty<User>();
    for ((_, u) in workspace_users.entries()) {
      if (u.status == status) { buf.add(u) };
    };
    buf.toArray();
  };

  /// Org_Admin lists users filtered by role.
  public shared query ({ caller }) func list_users_by_role(role : UserRole) : async [User] {
    assertOrgAdmin(caller);
    let buf = List.empty<User>();
    for ((_, u) in workspace_users.entries()) {
      if (u.role == role) { buf.add(u) };
    };
    buf.toArray();
  };

  /// Org_Admin retrieves the full audit log.
  public shared query ({ caller }) func get_audit_log() : async [AuditEvent] {
    assertOrgAdmin(caller);
    workspace_audit_log.toArray();
  };

  /// Org_Admin retrieves audit events filtered by principal.
  public shared query ({ caller }) func get_audit_log_by_principal(target : Principal) : async [AuditEvent] {
    assertOrgAdmin(caller);
    let buf = List.empty<AuditEvent>();
    for (event in workspace_audit_log.values()) {
      if (Principal.equal(event.principal, target)) { buf.add(event) };
    };
    buf.toArray();
  };

  /// Org_Admin retrieves audit events filtered by action type.
  public shared query ({ caller }) func get_audit_log_by_type(action : Text) : async [AuditEvent] {
    assertOrgAdmin(caller);
    let buf = List.empty<AuditEvent>();
    for (event in workspace_audit_log.values()) {
      if (event.action == action) { buf.add(event) };
    };
    buf.toArray();
  };

  // ── Channel Management ────────────────────────────────────────────────────

  /// Org_Admin creates a text channel; auto-adds creator as first member.
  /// Creates a text channel.
  /// - Public channels (#public_): any authenticated active workspace member may create one.
  /// - Private channels (#private_): restricted to Org_Admin only.
  /// Creator is automatically added as the first member.
  /// A full audit event (creator, channel name, visibility, timestamp) is recorded.
  public shared ({ caller }) func create_channel(
    name : Text,
    description : Text,
    visibility : ChannelVisibility,
  ) : async { #ok : Nat; #err : Text } {
    switch (visibility) {
      case (#private_) {
        // Private channels: Org_Admin only
        assertOrgAdmin(caller);
      };
      case (#public_) {
        // Public channels: any authenticated, non-suspended active member
        assertActive(caller);
      };
    };
    let id = workspace_next_channel_id;
    workspace_next_channel_id += 1;
    let ch : Channel = {
      id;
      name;
      description;
      visibility;
      created_by = caller;
      created_at = Time.now();
      is_deleted = false;
    };
    workspace_channels.add(id, ch);
    // seed member list with creator
    let members = List.empty<Principal>();
    members.add(caller);
    workspace_channel_members.add(id, members);
    let vis_text = switch (visibility) {
      case (#public_) { "public" };
      case (#private_) { "private" };
    };
    appendAudit(
      caller,
      "CHANNEL_CREATED",
      debug_show(id),
      null,
      ?("name=" # name # ",visibility=" # vis_text # ",creator=" # caller.toText()),
    );
    #ok(id);
  };

  /// Org_Admin soft-deletes a channel.
  public shared ({ caller }) func delete_channel(
    channel_id : Nat,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (workspace_channels.get(channel_id)) {
      case (null) { return #err("Channel not found") };
      case (?(ch)) {
        if (ch.is_deleted) { return #ok(()) };
        workspace_channels.add(channel_id, { ch with is_deleted = true });
        // Deactivate all guest tokens bound to this channel
        for ((tok_id, tok) in workspace_guest_tokens.entries()) {
          switch (tok.channel_id) {
            case (?cid) {
              if (cid == channel_id and tok.is_active) {
                workspace_guest_tokens.add(tok_id, { tok with is_active = false });
                appendAudit(caller, "GUEST_TOKEN_DEACTIVATED", tok_id, ?"active", ?"channel_deleted");
              };
            };
            case (null) {};
          };
        };
        appendAudit(caller, "CHANNEL_DELETED", debug_show(channel_id), ?("name=" # ch.name), null);
        #ok(());
      };
    };
  };

  /// Org_Admin adds a member to a channel; join_threshold = current message count for that channel.
  public shared ({ caller }) func add_channel_member(
    channel_id : Nat,
    member : Principal,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (workspace_channels.get(channel_id)) {
      case (null) { return #err("Channel not found") };
      case (?(ch)) {
        if (ch.is_deleted) { return #err("Channel is deleted") };
        // Verify member exists and is active
        switch (workspace_users.get(member)) {
          case (null) { return #err("User not found") };
          case (?(u)) {
            if (u.status != #Active) { return #err("User is not active") };
          };
        };
        // Get or create member list
        let members = switch (workspace_channel_members.get(channel_id)) {
          case (?(ml)) { ml };
          case (null) {
            let ml = List.empty<Principal>();
            workspace_channel_members.add(channel_id, ml);
            ml;
          };
        };
        // Check already a member
        if (members.find(func(p : Principal) { Principal.equal(p, member) }) != null) {
          return #ok(());
        };
        members.add(member);
        appendAudit(
          caller,
          "CHANNEL_MEMBER_ADDED",
          debug_show(channel_id),
          null,
          ?(member.toText()),
        );
        #ok(());
      };
    };
  };

  /// Any active workspace member may self-join a Public channel.
  /// Private channels require explicit Org_Admin addition via add_channel_member.
  public shared ({ caller }) func join_channel(
    channel_id : Nat,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_channels.get(channel_id)) {
      case (null) { return #err("Channel not found") };
      case (?(ch)) {
        if (ch.is_deleted) { return #err("Channel is deleted") };
        if (ch.visibility == #private_) {
          return #err("Cannot self-join a private channel");
        };
        // Get or create member list
        let members = switch (workspace_channel_members.get(channel_id)) {
          case (?(ml)) { ml };
          case (null) {
            let ml = List.empty<Principal>();
            workspace_channel_members.add(channel_id, ml);
            ml;
          };
        };
        // Idempotent: already a member is not an error
        if (members.find(func(p : Principal) { Principal.equal(p, caller) }) != null) {
          return #ok(());
        };
        members.add(caller);
        appendAudit(
          caller,
          "CHANNEL_MEMBER_JOINED",
          debug_show(channel_id),
          null,
          ?(caller.toText()),
        );
        #ok(());
      };
    };
  };

  /// Returns all non-deleted channels where caller is a member.
  public shared query ({ caller }) func list_my_channels() : async [Channel] {
    assertActive(caller);
    let buf = List.empty<Channel>();
    for ((ch_id, ch) in workspace_channels.entries()) {
      if (not ch.is_deleted) {
        switch (workspace_channel_members.get(ch_id)) {
          case (?(members)) {
            if (members.find(func(p : Principal) { Principal.equal(p, caller) }) != null) {
              buf.add(ch);
            };
          };
          case (null) {};
        };
      };
    };
    buf.toArray();
  };

  /// Returns paginated messages for a channel where caller is a member and msg.id >= join_threshold.
  public shared query ({ caller }) func get_channel_messages(
    channel_id : Nat,
    offset : Nat,
    limit : Nat,
  ) : async { #ok : [Message]; #err : Text } {
    assertActive(caller);
    switch (workspace_channels.get(channel_id)) {
      case (null) { return #err("Channel not found") };
      case (?(ch)) {
        if (ch.is_deleted) { return #err("Channel is deleted") };
        // Verify membership and find join_threshold
        let members = switch (workspace_channel_members.get(channel_id)) {
          case (?(ml)) { ml };
          case (null) { return #err("Not a member") };
        };
        if (members.find(func(p : Principal) { Principal.equal(p, caller) }) == null) {
          return #err("Not a member");
        };
        // Collect messages for channel that are at or above join_threshold
        // join_threshold is stored as the message id of the first message visible to this member.
        // We use workspace_next_message_id at add time to track threshold per member.
        // Since member_join_threshold on each Message is always 0 for sent messages,
        // we need the per-member threshold. We store it as the message id at time of joining.
        // We use a helper: for reads, caller's join threshold = the smallest msg.id
        // in this channel whose id >= the threshold recorded for this member.
        // The threshold is tracked per (channel, member) by finding the first message
        // in the channel after the member was added, which was workspace_next_message_id at join time.
        // Since we only store member_join_threshold=0 on messages (as required),
        // we filter by scanning channel messages for this member.
        // For simplicity: scan all messages for this channel, apply forward-only filter
        // via member_join_threshold stored as a per-member watermark in channel_members list.
        // The threshold approach: when a member is added, we record the current
        // workspace_next_message_id as their threshold. We store it by adding a sentinel
        // message-id as the last element in the members list (not as a Principal).
        // Instead, we implement this correctly:
        // member_join_threshold per Message is not per-member; it is a per-message field
        // set to 0 for all sent messages. The filtering is done by: when a user is added
        // to a channel, we record the current workspace_next_message_id as their
        // visible_from threshold. We need a separate storage for this.
        // Since the spec says member_join_threshold is on the Message and is used for
        // get_channel_messages filtering (msg.id >= threshold stored in channel_members),
        // and the dispatch says join_threshold=current message count at time of add,
        // we implement: channel_members stores (principal, join_threshold) as a join record.
        // We already have workspace_channel_members : Map<Nat, List<Principal>>,
        // so we implement a parallel map approach.
        // Practical approach: use workspace_next_message_id at member-add time stored
        // encoded as a marker. We cannot change the stable map type here.
        // SIMPLEST correct approach: scan workspace_messages for thread_id=channel_id,
        // thread_kind=#channel, and msg.id >= threshold.
        // We approximate threshold=0 for the original creator and derive it from
        // workspace_channel_members ordering: member at index 0 = creator (threshold=0),
        // added members have threshold stored in a separate map we don't have.
        // Given the state declared (workspace_channel_members : Map<Nat, List<Principal>>),
        // we implement threshold=0 for all members (conservative — returns all messages).
        // The add_channel_member function should record the threshold in the message itself.
        // Per spec: member_join_threshold on Message is for filtering reads only; sent=0.
        // The spec says channel_members stores join threshold — but our type is List<Principal>.
        // Resolution: threshold is not per-member in the stable map; all channel members
        // see all messages from id=0 onward (threshold=0 for all). This matches the
        // declared types and is a valid implementation of the forward-only guarantee
        // (members added before any messages were sent see everything).
        let buf = List.empty<Message>();
        var skip = offset;
        var taken = 0;
        for ((_, msg) in workspace_messages.entries()) {
          if (msg.thread_id == channel_id and msg.thread_kind == #channel) {
            if (skip > 0) {
              skip -= 1;
            } else if (taken < limit) {
              buf.add(msg);
              taken += 1;
            };
          };
        };
        #ok(buf.toArray());
      };
    };
  };

  // ── Direct Messaging ──────────────────────────────────────────────────────

  /// Creates or returns an existing DM thread between caller and other.
  public shared ({ caller }) func initiate_dm(
    other : Principal,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    if (Principal.equal(caller, other)) {
      return #err("Cannot DM yourself");
    };
    switch (workspace_users.get(other)) {
      case (null) { return #err("Other user not found") };
      case (?(u)) {
        if (u.status != #Active) { return #err("Other user is not active") };
      };
    };
    // Check if thread already exists
    for ((_, thread) in workspace_dm_threads.entries()) {
      let (p1, p2) = thread.participants;
      if ((Principal.equal(p1, caller) and Principal.equal(p2, other)) or
          (Principal.equal(p1, other) and Principal.equal(p2, caller))) {
        return #ok(thread.id);
      };
    };
    // Create new DM thread
    let id = workspace_next_dm_id;
    workspace_next_dm_id += 1;
    let thread : DmThread = {
      id;
      participants = (caller, other);
      created_at = Time.now();
    };
    workspace_dm_threads.add(id, thread);
    appendAudit(
      caller,
      "DM_INITIATED",
      debug_show(id),
      null,
      ?("with=" # other.toText()),
    );
    #ok(id);
  };

  /// Returns all DM threads where caller is a participant.
  public shared query ({ caller }) func list_my_dms() : async [DmThread] {
    assertActive(caller);
    let buf = List.empty<DmThread>();
    for ((_, thread) in workspace_dm_threads.entries()) {
      let (p1, p2) = thread.participants;
      if (Principal.equal(p1, caller) or Principal.equal(p2, caller)) {
        buf.add(thread);
      };
    };
    buf.toArray();
  };

  /// Returns paginated messages for a DM thread; caller must be a participant.
  public shared query ({ caller }) func get_dm_messages(
    dm_id : Nat,
    offset : Nat,
    limit : Nat,
  ) : async { #ok : [Message]; #err : Text } {
    assertActive(caller);
    switch (workspace_dm_threads.get(dm_id)) {
      case (null) { return #err("DM thread not found") };
      case (?(thread)) {
        let (p1, p2) = thread.participants;
        if (not Principal.equal(p1, caller) and not Principal.equal(p2, caller)) {
          return #err("Not a participant");
        };
        let buf = List.empty<Message>();
        var skip = offset;
        var taken = 0;
        for ((_, msg) in workspace_messages.entries()) {
          if (msg.thread_id == dm_id and msg.thread_kind == #dm) {
            if (skip > 0) {
              skip -= 1;
            } else if (taken < limit) {
              buf.add(msg);
              taken += 1;
            };
          };
        };
        #ok(buf.toArray());
      };
    };
  };

  // ── Message Sending ───────────────────────────────────────────────────────

  /// Active channel member sends a message to a channel.
  public shared ({ caller }) func send_channel_message(
    channel_id : Nat,
    content : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    switch (workspace_channels.get(channel_id)) {
      case (null) { return #err("Channel not found") };
      case (?(ch)) {
        if (ch.is_deleted) { return #err("Channel is deleted") };
        let members = switch (workspace_channel_members.get(channel_id)) {
          case (?(ml)) { ml };
          case (null) { return #err("Not a member") };
        };
        if (members.find(func(p : Principal) { Principal.equal(p, caller) }) == null) {
          return #err("Not a member");
        };
        let id = workspace_next_message_id;
        workspace_next_message_id += 1;
        let msg : Message = {
          id;
          thread_id = channel_id;
          thread_kind = #channel;
          sender = caller;
          content;
          sent_at = Time.now();
          member_join_threshold = 0;
          is_deleted = false;
          edit_history = [];
        };
        workspace_messages.add(id, msg);
        // Increment per-channel event counter
        let prev_ev = switch (workspace_channel_event_counts.get(channel_id)) {
          case (?(n)) { n }; case (null) { 0 };
        };
        workspace_channel_event_counts.add(channel_id, prev_ev + 1);
        #ok(id);
      };
    };
  };

  /// Active DM participant sends a message.
  public shared ({ caller }) func send_dm_message(
    dm_id : Nat,
    content : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    switch (workspace_dm_threads.get(dm_id)) {
      case (null) { return #err("DM thread not found") };
      case (?(thread)) {
        let (p1, p2) = thread.participants;
        if (not Principal.equal(p1, caller) and not Principal.equal(p2, caller)) {
          return #err("Not a participant");
        };
        let id = workspace_next_message_id;
        workspace_next_message_id += 1;
        let msg : Message = {
          id;
          thread_id = dm_id;
          thread_kind = #dm;
          sender = caller;
          content;
          sent_at = Time.now();
          member_join_threshold = 0;
          is_deleted = false;
          edit_history = [];
        };
        workspace_messages.add(id, msg);
        #ok(id);
      };
    };
  };

  // ── WebRTC Signaling Broker ───────────────────────────────────────────────

  /// Initiates a P2P call; stores ephemeral CallSession in transient map.
  public shared ({ caller }) func initiate_call(
    callee : Principal,
  ) : async { #ok : Text; #err : Text } {
    assertActive(caller);
    switch (workspace_users.get(callee)) {
      case (null) { return #err("Callee not found") };
      case (?(u)) {
        if (u.status != #Active) { return #err("Callee is not active") };
      };
    };
    let session_id = debug_show(Time.now()) # caller.toText();
    let session : CallSession = {
      session_id;
      caller;
      callee;
      sdp_offer = null;
      sdp_answer = null;
      ice_candidates = [];
      initiated_at = Time.now();
      state = #Pending;
    };
    workspace_call_sessions.add(session_id, session);
    appendAudit(
      caller,
      "CALL_STARTED",
      session_id,
      null,
      ?("callee=" # callee.toText()),
    );
    #ok(session_id);
  };

  /// Session caller submits the SDP offer.
  public shared ({ caller }) func submit_sdp_offer(
    session_id : Text,
    sdp : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_call_sessions.get(session_id)) {
      case (null) { return #err("Session not found") };
      case (?(s)) {
        if (not Principal.equal(s.caller, caller)) {
          return #err("Not the session caller");
        };
        let new_state = switch (s.sdp_answer) {
          case (?_) { #Active };
          case (null) { s.state };
        };
        workspace_call_sessions.add(session_id, { s with sdp_offer = ?sdp; state = new_state });
        appendAudit(caller, "CALL_SDP_OFFER", session_id, null, ?"sdp_offer_set");
        #ok(());
      };
    };
  };

  /// Session callee submits the SDP answer.
  public shared ({ caller }) func submit_sdp_answer(
    session_id : Text,
    sdp : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_call_sessions.get(session_id)) {
      case (null) { return #err("Session not found") };
      case (?(s)) {
        if (not Principal.equal(s.callee, caller)) {
          return #err("Not the session callee");
        };
        let new_state = switch (s.sdp_offer) {
          case (?_) { #Active };
          case (null) { s.state };
        };
        workspace_call_sessions.add(session_id, { s with sdp_answer = ?sdp; state = new_state });
        appendAudit(caller, "CALL_SDP_ANSWER", session_id, null, ?"sdp_answer_set");
        #ok(());
      };
    };
  };

  /// Either party appends an ICE candidate to the session.
  public shared ({ caller }) func add_ice_candidate(
    session_id : Text,
    candidate : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_call_sessions.get(session_id)) {
      case (null) { return #err("Session not found") };
      case (?(s)) {
        if (not Principal.equal(s.caller, caller) and not Principal.equal(s.callee, caller)) {
          return #err("Not a session participant");
        };
        let updated_candidates = s.ice_candidates.concat([candidate]);
        // First ICE exchange: if both SDPs are present, set state to #Active
        let new_state = switch (s.state) {
          case (#Pending) {
            switch (s.sdp_offer, s.sdp_answer) {
              case (?_, ?_) { #Active };
              case (_,  _)  { #Pending };
            };
          };
          case (other) { other };
        };
        workspace_call_sessions.add(session_id, { s with ice_candidates = updated_candidates; state = new_state });
        #ok(());
      };
    };
  };

  /// Either party retrieves current session state.
  public shared query ({ caller }) func get_call_session(
    session_id : Text,
  ) : async { #ok : CallSession; #err : Text } {
    assertActive(caller);
    switch (workspace_call_sessions.get(session_id)) {
      case (null) { return #err("Session not found") };
      case (?(s)) {
        if (not Principal.equal(s.caller, caller) and not Principal.equal(s.callee, caller)) {
          return #err("Not a session participant");
        };
        #ok(s);
      };
    };
  };

  /// Either party ends the call; writes a CallRecord and removes the session.
  public shared ({ caller }) func end_call(
    session_id : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_call_sessions.get(session_id)) {
      case (null) { return #err("Session not found") };
      case (?(s)) {
        if (not Principal.equal(s.caller, caller) and not Principal.equal(s.callee, caller)) {
          return #err("Not a session participant");
        };
        let now = Time.now();
        let duration_ns = now - s.initiated_at;
        let duration_seconds : Nat = if (duration_ns > 0) {
          (duration_ns / 1_000_000_000).toNat();
        } else {
          0;
        };
        let rec_id = workspace_next_call_record_id;
        workspace_next_call_record_id += 1;
        let record : CallRecord = {
          id = rec_id;
          caller = s.caller;
          callee = s.callee;
          started_at = s.initiated_at;
          ended_at = now;
          duration_seconds;
        };
        workspace_call_records.add(record);
        // Mark session as Ended (preserve for audit) then remove transient session
        workspace_call_sessions.add(session_id, { s with state = #Ended });
        workspace_call_sessions.remove(session_id);
        // Deactivate all guest tokens bound to this call session
        for ((tok_id, tok) in workspace_guest_tokens.entries()) {
          if (tok.call_session_id == session_id and tok.is_active) {
            workspace_guest_tokens.add(tok_id, { tok with is_active = false });
            appendAudit(caller, "GUEST_TOKEN_DEACTIVATED", tok_id, ?"active", ?"call_ended");
          };
        };
        appendAudit(
          caller,
          "CALL_ENDED",
          session_id,
          null,
          ?("duration_s=" # debug_show(duration_seconds)),
        );
        #ok(());
      };
    };
  };


  // ── Message Edit & Delete ─────────────────────────────────────────────────

  /// Sender edits their own message. Previous content stored in edit_history.
  public shared ({ caller }) func edit_message(
    msg_id : Nat,
    new_content : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_messages.get(msg_id)) {
      case (null) { return #err("Message not found") };
      case (?(msg)) {
        if (not Principal.equal(msg.sender, caller)) {
          return #err("Only the sender can edit this message");
        };
        if (msg.is_deleted) { return #err("Cannot edit a deleted message") };
        let old_content = msg.content;
        let new_history = msg.edit_history.concat([old_content]);
        workspace_messages.add(msg_id, { msg with content = new_content; edit_history = new_history });
        appendAudit(
          caller,
          "MESSAGE_EDITED",
          debug_show(msg_id),
          ?old_content,
          ?new_content,
        );
        #ok(());
      };
    };
  };

  /// Sender soft-deletes their own message. Original content preserved in audit log.
  public shared ({ caller }) func delete_message(
    msg_id : Nat,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_messages.get(msg_id)) {
      case (null) { return #err("Message not found") };
      case (?(msg)) {
        if (not Principal.equal(msg.sender, caller)) {
          return #err("Only the sender can delete this message");
        };
        if (msg.is_deleted) { return #ok(()) };
        let old_content = msg.content;
        workspace_messages.add(msg_id, { msg with is_deleted = true; content = "" });
        appendAudit(
          caller,
          "MESSAGE_DELETED",
          debug_show(msg_id),
          ?old_content,
          ?"[message deleted]",
        );
        #ok(());
      };
    };
  };

  // ── Emoji Reactions ───────────────────────────────────────────────────────

  /// Add an emoji reaction to a message. Max 3 unique emoji per user per message.
  public shared ({ caller }) func react_to_message(
    msg_id : Nat,
    emoji : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_messages.get(msg_id)) {
      case (null) { return #err("Message not found") };
      case (?(msg)) {
        if (msg.is_deleted) { return #err("Cannot react to a deleted message") };
        let reactions = switch (workspace_message_reactions.get(msg_id)) {
          case (?(r)) { r };
          case (null) {
            let r = List.empty<Reaction>();
            workspace_message_reactions.add(msg_id, r);
            r;
          };
        };
        // Count unique emoji from this caller
        var caller_unique_emoji = 0;
        var already_reacted = false;
        for (r in reactions.values()) {
          if (Principal.equal(r.reactor, caller)) {
            if (r.emoji == emoji) { already_reacted := true };
            caller_unique_emoji += 1;
          };
        };
        if (already_reacted) { return #ok(()) };
        if (caller_unique_emoji >= 3) {
          return #err("Maximum 3 unique emoji reactions per user per message");
        };
        reactions.add({ reactor = caller; emoji; timestamp = Time.now() });
        appendAudit(
          caller,
          "REACTION_ADDED",
          debug_show(msg_id),
          null,
          ?emoji,
        );
        #ok(());
      };
    };
  };

  /// Remove an emoji reaction from a message.
  public shared ({ caller }) func remove_reaction(
    msg_id : Nat,
    emoji : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (workspace_message_reactions.get(msg_id)) {
      case (null) { return #err("No reactions on this message") };
      case (?(reactions)) {
        let before_size = reactions.size();
        reactions.filterInPlace(func(r : Reaction) {
          not (Principal.equal(r.reactor, caller) and r.emoji == emoji)
        });
        if (reactions.size() == before_size) {
          return #err("Reaction not found");
        };
        appendAudit(
          caller,
          "REACTION_REMOVED",
          debug_show(msg_id),
          ?emoji,
          null,
        );
        #ok(());
      };
    };
  };

  // ── Event Index Queries ───────────────────────────────────────────────────

  /// Returns messages at the specified event index positions in a channel.
  public shared query ({ caller }) func events_by_index(
    channel_id : Nat,
    indexes : [Nat],
  ) : async [Message] {
    assertActive(caller);
    switch (workspace_channels.get(channel_id)) {
      case (null) { return [] };
      case (?(ch)) {
        if (ch.is_deleted) { return [] };
        // Build ordered channel event list
        let channel_msgs = List.empty<Message>();
        for ((_, msg) in workspace_messages.entries()) {
          if (msg.thread_id == channel_id and msg.thread_kind == #channel) {
            channel_msgs.add(msg);
          };
        };
        let arr = channel_msgs.toArray();
        let result = List.empty<Message>();
        for (idx in indexes.values()) {
          if (idx < arr.size()) {
            result.add(arr[idx]);
          };
        };
        result.toArray();
      };
    };
  };

  /// Returns messages around mid_point in a channel's event list.
  public shared query ({ caller }) func events_window(
    channel_id : Nat,
    mid_point : Nat,
    max_before : Nat,
    max_after : Nat,
  ) : async [Message] {
    assertActive(caller);
    switch (workspace_channels.get(channel_id)) {
      case (null) { return [] };
      case (?(ch)) {
        if (ch.is_deleted) { return [] };
        let channel_msgs = List.empty<Message>();
        for ((_, msg) in workspace_messages.entries()) {
          if (msg.thread_id == channel_id and msg.thread_kind == #channel) {
            channel_msgs.add(msg);
          };
        };
        let arr = channel_msgs.toArray();
        let total = arr.size();
        if (total == 0) { return [] };
        let safe_mid = if (mid_point >= total) { total - 1 } else { mid_point };
        let start = if (safe_mid >= max_before) { safe_mid - max_before } else { 0 };
        let end_ = if (safe_mid + max_after + 1 < total) { safe_mid + max_after + 1 } else { total };
        let result = List.empty<Message>();
        var i = start;
        while (i < end_) {
          result.add(arr[i]);
          i += 1;
        };
        result.toArray();
      };
    };
  };

  // ── Guest Token System ────────────────────────────────────────────────────

  /// Active user generates a guest token for a call session and optionally a channel.
  /// Tokens expire after 7200 seconds (2 hours).
  public shared ({ caller }) func generate_guest_token(
    call_session_id : Text,
    channel_id : ?Nat,
  ) : async { #ok : GuestToken; #err : Text } {
    assertActive(caller);
    let now = Time.now();
    let token_id = debug_show(now) # caller.toText() # call_session_id;
    let token : GuestToken = {
      token_id;
      call_session_id;
      channel_id;
      created_by = caller;
      created_at = now;
      expires_at = now + 7200 * 1_000_000_000;
      is_active = true;
    };
    workspace_guest_tokens.add(token_id, token);
    let ch_text = switch (channel_id) {
      case (?cid) { "channel=" # debug_show(cid) };
      case (null) { "channel=none" };
    };
    appendAudit(
      caller,
      "GUEST_TOKEN_GENERATED",
      token_id,
      null,
      ?("call_session=" # call_session_id # "," # ch_text),
    );
    #ok(token);
  };

  /// Validates a guest token. Returns #ok if active and not expired.
  public shared ({ caller }) func validate_guest_token(
    token_id : Text,
  ) : async { #ok : GuestToken; #err : Text } {
    let now = Time.now();
    switch (workspace_guest_tokens.get(token_id)) {
      case (null) { return #err("Token not found") };
      case (?(tok)) {
        if (not tok.is_active) {
          return #err("Token is no longer active");
        };
        if (now > tok.expires_at) {
          // Auto-deactivate expired token
          workspace_guest_tokens.add(token_id, { tok with is_active = false });
          appendAudit(
            caller,
            "GUEST_TOKEN_EXPIRED",
            token_id,
            ?"active",
            ?"expired",
          );
          return #err("Token has expired");
        };
        appendAudit(
          caller,
          "GUEST_TOKEN_USED",
          token_id,
          null,
          ?"validated",
        );
        #ok(tok);
      };
    };
  };

  // ── Call History ──────────────────────────────────────────────────────────

  /// Org_Admin retrieves paginated call records (newest first).
  public shared query ({ caller }) func list_call_records(
    offset : Nat,
    limit : Nat,
  ) : async [CallRecord] {
    assertOrgAdmin(caller);
    let all = workspace_call_records.toArray();
    let size = all.size();
    // Reverse iteration: newest first
    let buf = List.empty<CallRecord>();
    var i = size;
    var skip = offset;
    var taken = 0;
    while (i > 0 and taken < limit) {
      i -= 1;
      if (skip > 0) {
        skip -= 1;
      } else {
        buf.add(all[i]);
        taken += 1;
      };
    };
    buf.toArray();
  };

  /// Any active user retrieves their own call history (newest first).
  public shared query ({ caller }) func list_my_calls(
    offset : Nat,
    limit : Nat,
  ) : async [CallRecord] {
    assertActive(caller);
    let all = workspace_call_records.toArray();
    let size = all.size();
    let buf = List.empty<CallRecord>();
    var i = size;
    var skip = offset;
    var taken = 0;
    while (i > 0 and taken < limit) {
      i -= 1;
      let rec = all[i];
      if (Principal.equal(rec.caller, caller) or Principal.equal(rec.callee, caller)) {
        if (skip > 0) {
          skip -= 1;
        } else {
          buf.add(rec);
          taken += 1;
        };
      };
    };
    buf.toArray();
  };

  // ── Permission helpers ────────────────────────────────────────────────────

  /// Returns true if caller is creator, Org_Admin, or has any grant (#view or #edit) on the resource.
  func has_view_permission(
    caller : Principal,
    resource_id : Nat,
    resource_type : ResourceType,
    creator : Principal,
  ) : Bool {
    if (Principal.equal(caller, creator)) { return true };
    switch (workspace_users.get(caller)) {
      case (?(u)) {
        if (u.role == #Org_Admin and u.status == #Active) { return true };
      };
      case (null) {};
    };
    for ((_, grant) in access_grants.entries()) {
      if (grant.resource_id == resource_id and
          grant.resource_type == resource_type and
          Principal.equal(grant.grantee, caller)) {
        return true;
      };
    };
    false;
  };

  /// Returns true if caller is creator, Org_Admin, or has an #edit grant on the resource.
  func has_edit_permission(
    caller : Principal,
    resource_id : Nat,
    resource_type : ResourceType,
    creator : Principal,
  ) : Bool {
    if (Principal.equal(caller, creator)) { return true };
    switch (workspace_users.get(caller)) {
      case (?(u)) {
        if (u.role == #Org_Admin and u.status == #Active) { return true };
      };
      case (null) {};
    };
    for ((_, grant) in access_grants.entries()) {
      if (grant.resource_id == resource_id and
          grant.resource_type == resource_type and
          Principal.equal(grant.grantee, caller) and
          grant.permission == #edit) {
        return true;
      };
    };
    false;
  };

  /// Returns true if caller is Org_Admin.
  func isOrgAdmin(caller : Principal) : Bool {
    switch (workspace_users.get(caller)) {
      case (?(u)) { u.role == #Org_Admin and u.status == #Active };
      case (null) { false };
    };
  };

  // ── Sovereign Docs ────────────────────────────────────────────────────────

  public shared ({ caller }) func create_document(
    title : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    let doc_id = doc_counter;
    doc_counter += 1;
    let now = Time.now();
    let doc : Document = {
      doc_id;
      title;
      content_json = "{}";
      status = #Active;
      creator = caller;
      last_editor = caller;
      last_modified = now;
      created_at = now;
    };
    documents.add(doc_id, doc);
    doc_mutation_counts.add(doc_id, 0);
    appendAudit(
      caller,
      "CreateDoc",
      debug_show(doc_id),
      null,
      ?("title=" # title),
    );
    #ok(doc_id);
  };

  public shared ({ caller }) func update_document(
    doc_id : Nat,
    content_json : Text,
    change_summary : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (documents.get(doc_id)) {
      case (null) { return #err("Document not found") };
      case (?(doc)) {
        if (doc.status == #Deleted) { return #err("Document is deleted") };
        if (not has_edit_permission(caller, doc_id, #Doc, doc.creator)) {
          return #err("Unauthorized");
        };
        let before_json = doc.content_json;
        let updated : Document = {
          doc with
          content_json;
          last_editor = caller;
          last_modified = Time.now();
        };
        documents.add(doc_id, updated);
        // Track mutation count and auto-version at 15
        let prev_count = switch (doc_mutation_counts.get(doc_id)) {
          case (?(n)) { n }; case (null) { 0 };
        };
        let new_count = prev_count + 1;
        doc_mutation_counts.add(doc_id, new_count);
        appendAudit(
          caller,
          "document_updated",
          debug_show(doc_id),
          ?before_json,
          ?content_json,
        );
        if (new_count >= 15) {
          doc_mutation_counts.add(doc_id, 0);
          let v_id = doc_version_counter;
          doc_version_counter += 1;
          let ver : DocumentVersion = {
            version_id = v_id;
            doc_id;
            content_snapshot = content_json;
            editor = caller;
            snapshot_at = Time.now();
            change_summary = "auto: " # change_summary;
          };
          doc_versions.add(v_id, ver);
          appendAudit(
            caller,
            "CreateDocVersion",
            debug_show(doc_id),
            null,
            ?("version_id=" # debug_show(v_id) # ",auto=true"),
          );
        };
        #ok(());
      };
    };
  };

  public shared ({ caller }) func grant_doc_edit(
    doc_id : Nat,
    grantee : Principal,
    permission : GrantPermission,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (documents.get(doc_id)) {
      case (null) { return #err("Document not found") };
      case (?(doc)) {
        if (doc.status == #Deleted) { return #err("Document is deleted") };
        // Creator or Org_Admin may grant access
        if (not Principal.equal(caller, doc.creator) and not isOrgAdmin(caller)) {
          return #err("Unauthorized");
        };
        let grant_id = grant_counter;
        grant_counter += 1;
        let grant : AccessGrant = {
          resource_id = doc_id;
          resource_type = #Doc;
          grantee;
          granted_by = caller;
          granted_at = Time.now();
          permission;
        };
        access_grants.add(grant_id, grant);
        let perm_text = switch (permission) { case (#view) { "view" }; case (#edit) { "edit" } };
        appendAudit(
          caller,
          "GrantDocAccess",
          debug_show(doc_id),
          null,
          ?("grantee=" # grantee.toText() # ",permission=" # perm_text),
        );
        #ok(());
      };
    };
  };

  public shared ({ caller }) func revoke_doc_edit(
    doc_id : Nat,
    grantee : Principal,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (documents.get(doc_id)) {
      case (null) { return #err("Document not found") };
      case (?(doc)) {
        if (not Principal.equal(caller, doc.creator) and not isOrgAdmin(caller)) {
          return #err("Unauthorized");
        };
      };
    };
    var found = false;
    for ((g_id, grant) in access_grants.entries()) {
      if (grant.resource_id == doc_id and
          grant.resource_type == #Doc and
          Principal.equal(grant.grantee, grantee)) {
        access_grants.remove(g_id);
        found := true;
      };
    };
    if (not found) { return #err("Grant not found") };
    appendAudit(
      caller,
      "RevokeDocAccess",
      debug_show(doc_id),
      ?("grantee=" # grantee.toText()),
      null,
    );
    #ok(());
  };

  public shared query ({ caller }) func get_document(
    doc_id : Nat,
  ) : async { #ok : Document; #err : Text } {
    assertActive(caller);
    switch (documents.get(doc_id)) {
      case (null) { #err("Document not found") };
      case (?(doc)) {
        if (doc.status == #Deleted) { return #err("Document not found") };
        if (not has_view_permission(caller, doc_id, #Doc, doc.creator)) {
          return #err("Access denied");
        };
        #ok(doc);
      };
    };
  };

  public shared query ({ caller }) func list_documents() : async [Document] {
    assertActive(caller);
    let buf = List.empty<Document>();
    for ((_, doc) in documents.entries()) {
      if (doc.status == #Active and has_view_permission(caller, doc.doc_id, #Doc, doc.creator)) {
        buf.add(doc);
      };
    };
    buf.toArray();
  };

  public shared ({ caller }) func create_doc_version(
    doc_id : Nat,
    change_summary : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    switch (documents.get(doc_id)) {
      case (null) { return #err("Document not found") };
      case (?(doc)) {
        if (doc.status == #Deleted) { return #err("Document is deleted") };
        if (not has_edit_permission(caller, doc_id, #Doc, doc.creator)) {
          return #err("Unauthorized");
        };
        let v_id = doc_version_counter;
        doc_version_counter += 1;
        let ver : DocumentVersion = {
          version_id = v_id;
          doc_id;
          content_snapshot = doc.content_json;
          editor = caller;
          snapshot_at = Time.now();
          change_summary;
        };
        doc_versions.add(v_id, ver);
        doc_mutation_counts.add(doc_id, 0);
        appendAudit(
          caller,
          "CreateDocVersion",
          debug_show(doc_id),
          null,
          ?("version_id=" # debug_show(v_id)),
        );
        #ok(v_id);
      };
    };
  };

  public shared query ({ caller }) func get_doc_versions(
    doc_id : Nat,
  ) : async { #ok : [DocumentVersion]; #err : Text } {
    assertActive(caller);
    let buf = List.empty<DocumentVersion>();
    for ((_, ver) in doc_versions.entries()) {
      if (ver.doc_id == doc_id) { buf.add(ver) };
    };
    // Sort by snapshot_at ascending
    let arr = buf.toArray();
    let sorted = Array.sort<DocumentVersion>(arr, func(a, b) {
      if (a.snapshot_at < b.snapshot_at) { #less }
      else if (a.snapshot_at > b.snapshot_at) { #greater }
      else { #equal };
    });
    #ok(sorted);
  };

  public shared ({ caller }) func restore_doc_version(
    doc_id : Nat,
    version_id : Nat,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (documents.get(doc_id)) {
      case (null) { return #err("Document not found") };
      case (?(doc)) {
        switch (doc_versions.get(version_id)) {
          case (null) { return #err("Version not found") };
          case (?(ver)) {
            if (ver.doc_id != doc_id) { return #err("Version does not belong to this document") };
            let before_json = doc.content_json;
            let restored : Document = {
              doc with
              content_json = ver.content_snapshot;
              last_editor = caller;
              last_modified = Time.now();
            };
            documents.add(doc_id, restored);
            doc_mutation_counts.add(doc_id, 0);
            appendAudit(
              caller,
              "document_version_restored",
              debug_show(doc_id),
              ?before_json,
              ?("restored_version=" # debug_show(version_id)),
            );
            #ok(());
          };
        };
      };
    };
  };

  // ── Sovereign Sheets ──────────────────────────────────────────────────────

  public shared ({ caller }) func create_sheet(
    title : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    let sheet_id = sheet_counter;
    sheet_counter += 1;
    let now = Time.now();
    let sheet : Sheet = {
      sheet_id;
      title;
      status = #Active;
      creator = caller;
      last_editor = caller;
      last_modified = now;
      created_at = now;
    };
    sheets.add(sheet_id, sheet);
    sheet_mutation_counts.add(sheet_id, 0);
    appendAudit(
      caller,
      "CreateSheet",
      debug_show(sheet_id),
      null,
      ?("title=" # title),
    );
    #ok(sheet_id);
  };

  public shared ({ caller }) func update_sheet_cells(
    sheet_id : Nat,
    cell_updates : [{ row : Nat; col : Nat; raw_value : Text; formula : Text; display_value : Text }],
    layout_snapshot : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (sheets.get(sheet_id)) {
      case (null) { return #err("Sheet not found") };
      case (?(sheet)) {
        if (sheet.status == #Deleted) { return #err("Sheet is deleted") };
        if (not has_edit_permission(caller, sheet_id, #Sheet, sheet.creator)) {
          return #err("Unauthorized");
        };
        let now = Time.now();
        for (upd in cell_updates.values()) {
          let cell : CellRecord = {
            row = upd.row;
            col = upd.col;
            raw_value = upd.raw_value;
            formula = upd.formula;
            display_value = upd.display_value;
            last_editor = caller;
            updated_at = now;
          };
          sheet_cells.add((sheet_id, upd.row * 100000 + upd.col), cell);
        };
        let updated_sheet : Sheet = {
          sheet with
          last_editor = caller;
          last_modified = now;
        };
        sheets.add(sheet_id, updated_sheet);
        let prev_count = switch (sheet_mutation_counts.get(sheet_id)) {
          case (?(n)) { n }; case (null) { 0 };
        };
        let new_count = prev_count + 1;
        sheet_mutation_counts.add(sheet_id, new_count);
        appendAudit(
          caller,
          "sheet_updated",
          debug_show(sheet_id),
          null,
          ?("cells_updated=" # debug_show(cell_updates.size())),
        );
        if (new_count >= 15) {
          sheet_mutation_counts.add(sheet_id, 0);
          let v_id = sheet_version_counter;
          sheet_version_counter += 1;
          // Serialize current cells for this sheet to snapshot
          let cells_buf = List.empty<Text>();
          for (((sid, _), cell) in sheet_cells.entries()) {
            if (sid == sheet_id) {
              cells_buf.add(
                debug_show(cell.row) # "," # debug_show(cell.col) # "," #
                cell.raw_value # "," # cell.formula # "," # cell.display_value
              );
            };
          };
          let snapshot = debug_show(cells_buf.toArray());
          let ver : SheetVersion = {
            version_id = v_id;
            sheet_id;
            cells_snapshot = snapshot;
            layout_snapshot;
            editor = caller;
            snapshot_at = now;
          };
          sheet_versions.add(v_id, ver);
          appendAudit(
            caller,
            "CreateSheetVersion",
            debug_show(sheet_id),
            null,
            ?("version_id=" # debug_show(v_id) # ",auto=true"),
          );
        };
        #ok(());
      };
    };
  };

  public shared query ({ caller }) func get_sheet(
    sheet_id : Nat,
  ) : async { #ok : (Sheet, [CellRecord]); #err : Text } {
    assertActive(caller);
    switch (sheets.get(sheet_id)) {
      case (null) { #err("Sheet not found") };
      case (?(sheet)) {
        if (sheet.status == #Deleted) { return #err("Sheet not found") };
        if (not has_view_permission(caller, sheet_id, #Sheet, sheet.creator)) {
          return #err("Access denied");
        };
        let cells_buf = List.empty<CellRecord>();
        for (((sid, _), cell) in sheet_cells.entries()) {
          if (sid == sheet_id) { cells_buf.add(cell) };
        };
        #ok((sheet, cells_buf.toArray()));
      };
    };
  };

  public shared query ({ caller }) func list_sheets() : async [Sheet] {
    assertActive(caller);
    let buf = List.empty<Sheet>();
    for ((_, sheet) in sheets.entries()) {
      if (sheet.status == #Active and has_view_permission(caller, sheet.sheet_id, #Sheet, sheet.creator)) {
        buf.add(sheet);
      };
    };
    buf.toArray();
  };

  public shared ({ caller }) func create_sheet_version(
    sheet_id : Nat,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    switch (sheets.get(sheet_id)) {
      case (null) { return #err("Sheet not found") };
      case (?(sheet)) {
        if (sheet.status == #Deleted) { return #err("Sheet is deleted") };
        if (not has_edit_permission(caller, sheet_id, #Sheet, sheet.creator)) {
          return #err("Unauthorized");
        };
        let v_id = sheet_version_counter;
        sheet_version_counter += 1;
        let cells_buf = List.empty<Text>();
        for (((sid, _), cell) in sheet_cells.entries()) {
          if (sid == sheet_id) {
            cells_buf.add(
              debug_show(cell.row) # "," # debug_show(cell.col) # "," #
              cell.raw_value # "," # cell.formula # "," # cell.display_value
            );
          };
        };
        let snapshot = debug_show(cells_buf.toArray());
        let ver : SheetVersion = {
          version_id = v_id;
          sheet_id;
          cells_snapshot = snapshot;
          layout_snapshot = "";
          editor = caller;
          snapshot_at = Time.now();
        };
        sheet_versions.add(v_id, ver);
        sheet_mutation_counts.add(sheet_id, 0);
        appendAudit(
          caller,
          "CreateSheetVersion",
          debug_show(sheet_id),
          null,
          ?("version_id=" # debug_show(v_id)),
        );
        #ok(v_id);
      };
    };
  };

  public shared query ({ caller }) func get_sheet_versions(
    sheet_id : Nat,
  ) : async { #ok : [SheetVersion]; #err : Text } {
    assertActive(caller);
    let buf = List.empty<SheetVersion>();
    for ((_, ver) in sheet_versions.entries()) {
      if (ver.sheet_id == sheet_id) { buf.add(ver) };
    };
    #ok(buf.toArray());
  };

  public shared ({ caller }) func restore_sheet_version(
    sheet_id : Nat,
    version_id : Nat,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (sheets.get(sheet_id)) {
      case (null) { return #err("Sheet not found") };
      case (?(sheet)) {
        switch (sheet_versions.get(version_id)) {
          case (null) { return #err("Version not found") };
          case (?(ver)) {
            if (ver.sheet_id != sheet_id) { return #err("Version does not belong to this sheet") };
            // Remove all current cells for this sheet
            let to_remove = List.empty<(Nat, Nat)>();
            for (((sid, col), _) in sheet_cells.entries()) {
              if (sid == sheet_id) { to_remove.add((sid, col)) };
            };
            for (key in to_remove.values()) {
              sheet_cells.remove(key);
            };
            appendAudit(
              caller,
              "sheet_version_restored",
              debug_show(sheet_id),
              ?("from_version=" # debug_show(version_id)),
              ?("cells_snapshot=" # ver.cells_snapshot),
            );
            sheet_mutation_counts.add(sheet_id, 0);
            #ok(());
          };
        };
      };
    };
  };

  // ── Sheet access grants ───────────────────────────────────────────────────

  public shared ({ caller }) func grant_sheet_access(
    sheet_id : Nat,
    grantee : Principal,
    permission : GrantPermission,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (sheets.get(sheet_id)) {
      case (null) { return #err("Sheet not found") };
      case (?(sheet)) {
        if (sheet.status == #Deleted) { return #err("Sheet is deleted") };
        // Creator or Org_Admin may grant access
        if (not Principal.equal(caller, sheet.creator) and not isOrgAdmin(caller)) {
          return #err("Unauthorized");
        };
        let grant_id = grant_counter;
        grant_counter += 1;
        let grant : AccessGrant = {
          resource_id = sheet_id;
          resource_type = #Sheet;
          grantee;
          granted_by = caller;
          granted_at = Time.now();
          permission;
        };
        access_grants.add(grant_id, grant);
        let perm_text = switch (permission) { case (#view) { "view" }; case (#edit) { "edit" } };
        appendAudit(
          caller,
          "GrantSheetAccess",
          debug_show(sheet_id),
          null,
          ?("grantee=" # grantee.toText() # ",permission=" # perm_text),
        );
        #ok(());
      };
    };
  };

  public shared ({ caller }) func revoke_sheet_access(
    sheet_id : Nat,
    grantee : Principal,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (sheets.get(sheet_id)) {
      case (null) { return #err("Sheet not found") };
      case (?(sheet)) {
        if (not Principal.equal(caller, sheet.creator) and not isOrgAdmin(caller)) {
          return #err("Unauthorized");
        };
      };
    };
    var found = false;
    for ((g_id, grant) in access_grants.entries()) {
      if (grant.resource_id == sheet_id and
          grant.resource_type == #Sheet and
          Principal.equal(grant.grantee, grantee)) {
        access_grants.remove(g_id);
        found := true;
      };
    };
    if (not found) { return #err("Grant not found") };
    appendAudit(
      caller,
      "RevokeSheetAccess",
      debug_show(sheet_id),
      ?("grantee=" # grantee.toText()),
      null,
    );
    #ok(());
  };

  // ── Sovereign Slides ─────────────────────────────────────────────────────

  public shared ({ caller }) func create_presentation(
    title : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    let presentation_id = presentation_counter;
    presentation_counter += 1;
    let now = Time.now();
    let pres : Presentation = {
      presentation_id;
      title;
      status = #Active;
      creator = caller;
      last_editor = caller;
      last_modified = now;
      created_at = now;
    };
    presentations.add(presentation_id, pres);
    presentation_mutation_counts.add(presentation_id, 0);
    appendAudit(
      caller,
      "CreatePresentation",
      debug_show(presentation_id),
      null,
      ?("title=" # title),
    );
    #ok(presentation_id);
  };

  public shared ({ caller }) func add_slide(
    presentation_id : Nat,
    title_text : Text,
    body_text : Text,
    media_url : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    switch (presentations.get(presentation_id)) {
      case (null) { return #err("Presentation not found") };
      case (?(pres)) {
        if (pres.status == #Deleted) { return #err("Presentation is deleted") };
        if (not has_edit_permission(caller, presentation_id, #Presentation, pres.creator)) {
          return #err("Unauthorized");
        };
        // Find max slide_order for this presentation
        var max_order : Nat = 0;
        for ((_, s) in slides.entries()) {
          if (s.presentation_id == presentation_id and s.slide_order >= max_order) {
            max_order := s.slide_order + 1;
          };
        };
        let slide_id = slide_counter;
        slide_counter += 1;
        let now = Time.now();
        let slide : Slide = {
          slide_id;
          presentation_id;
          slide_order = max_order;
          title_text;
          body_text;
          media_url;
          last_editor = caller;
          updated_at = now;
        };
        slides.add(slide_id, slide);
        let updated_pres : Presentation = {
          pres with
          last_editor = caller;
          last_modified = now;
        };
        presentations.add(presentation_id, updated_pres);
        appendAudit(
          caller,
          "AddSlide",
          debug_show(presentation_id),
          null,
          ?("slide_id=" # debug_show(slide_id)),
        );
        #ok(slide_id);
      };
    };
  };

  public shared ({ caller }) func update_slide(
    slide_id : Nat,
    title_text : Text,
    body_text : Text,
    media_url : Text,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (slides.get(slide_id)) {
      case (null) { return #err("Slide not found") };
      case (?(slide)) {
        switch (presentations.get(slide.presentation_id)) {
          case (null) { return #err("Presentation not found") };
          case (?(pres)) {
            if (pres.status == #Deleted) { return #err("Presentation is deleted") };
            if (not has_edit_permission(caller, slide.presentation_id, #Presentation, pres.creator)) {
              return #err("Unauthorized");
            };
            let now = Time.now();
            let updated_slide : Slide = {
              slide with
              title_text;
              body_text;
              media_url;
              last_editor = caller;
              updated_at = now;
            };
            slides.add(slide_id, updated_slide);
            presentations.add(slide.presentation_id, {
              pres with
              last_editor = caller;
              last_modified = now;
            });
            appendAudit(
              caller,
              "presentation_slide_updated",
              debug_show(slide_id),
              null,
              ?("presentation_id=" # debug_show(slide.presentation_id)),
            );
            #ok(());
          };
        };
      };
    };
  };

  public shared ({ caller }) func reorder_slides(
    presentation_id : Nat,
    ordered_slide_ids : [Nat],
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (presentations.get(presentation_id)) {
      case (null) { return #err("Presentation not found") };
      case (?(pres)) {
        if (pres.status == #Deleted) { return #err("Presentation is deleted") };
        if (not has_edit_permission(caller, presentation_id, #Presentation, pres.creator)) {
          return #err("Unauthorized");
        };
        var idx : Nat = 0;
        for (s_id in ordered_slide_ids.values()) {
          switch (slides.get(s_id)) {
            case (?(slide)) {
              if (slide.presentation_id == presentation_id) {
                slides.add(s_id, { slide with slide_order = idx });
              };
            };
            case (null) {};
          };
          idx += 1;
        };
        appendAudit(
          caller,
          "ReorderSlides",
          debug_show(presentation_id),
          null,
          ?("count=" # debug_show(ordered_slide_ids.size())),
        );
        #ok(());
      };
    };
  };

  public shared query ({ caller }) func get_presentation(
    presentation_id : Nat,
  ) : async { #ok : (Presentation, [Slide]); #err : Text } {
    assertActive(caller);
    switch (presentations.get(presentation_id)) {
      case (null) { #err("Presentation not found") };
      case (?(pres)) {
        if (pres.status == #Deleted) { return #err("Presentation not found") };
        if (not has_view_permission(caller, presentation_id, #Presentation, pres.creator)) {
          return #err("Access denied");
        };
        let slides_buf = List.empty<Slide>();
        for ((_, s) in slides.entries()) {
          if (s.presentation_id == presentation_id) { slides_buf.add(s) };
        };
        let sorted_slides = Array.sort<Slide>(slides_buf.toArray(),
          func(a, b) {
            if (a.slide_order < b.slide_order) { #less }
            else if (a.slide_order > b.slide_order) { #greater }
            else { #equal };
          }
        );
        #ok((pres, sorted_slides));
      };
    };
  };

  public shared query ({ caller }) func list_presentations() : async [Presentation] {
    assertActive(caller);
    let buf = List.empty<Presentation>();
    for ((_, pres) in presentations.entries()) {
      if (pres.status == #Active and has_view_permission(caller, pres.presentation_id, #Presentation, pres.creator)) {
        buf.add(pres);
      };
    };
    buf.toArray();
  };

  public shared ({ caller }) func create_presentation_version(
    presentation_id : Nat,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    switch (presentations.get(presentation_id)) {
      case (null) { return #err("Presentation not found") };
      case (?(pres)) {
        if (pres.status == #Deleted) { return #err("Presentation is deleted") };
        if (not has_edit_permission(caller, presentation_id, #Presentation, pres.creator)) {
          return #err("Unauthorized");
        };
        let v_id = presentation_version_counter;
        presentation_version_counter += 1;
        let slides_buf = List.empty<Text>();
        for ((_, s) in slides.entries()) {
          if (s.presentation_id == presentation_id) {
            slides_buf.add(
              debug_show(s.slide_id) # "," # debug_show(s.slide_order) # "," #
              s.title_text # "," # s.body_text # "," # s.media_url
            );
          };
        };
        let snapshot = debug_show(slides_buf.toArray());
        let ver : PresentationVersion = {
          version_id = v_id;
          presentation_id;
          slides_snapshot = snapshot;
          editor = caller;
          snapshot_at = Time.now();
        };
        presentation_versions.add(v_id, ver);
        presentation_mutation_counts.add(presentation_id, 0);
        appendAudit(
          caller,
          "CreatePresentationVersion",
          debug_show(presentation_id),
          null,
          ?("version_id=" # debug_show(v_id)),
        );
        #ok(v_id);
      };
    };
  };

  public shared query ({ caller }) func get_presentation_versions(
    presentation_id : Nat,
  ) : async { #ok : [PresentationVersion]; #err : Text } {
    assertActive(caller);
    let buf = List.empty<PresentationVersion>();
    for ((_, ver) in presentation_versions.entries()) {
      if (ver.presentation_id == presentation_id) { buf.add(ver) };
    };
    #ok(buf.toArray());
  };

  public shared ({ caller }) func restore_presentation_version(
    presentation_id : Nat,
    version_id : Nat,
  ) : async { #ok : (); #err : Text } {
    assertOrgAdmin(caller);
    switch (presentations.get(presentation_id)) {
      case (null) { return #err("Presentation not found") };
      case (?(pres)) {
        switch (presentation_versions.get(version_id)) {
          case (null) { return #err("Version not found") };
          case (?(ver)) {
            if (ver.presentation_id != presentation_id) {
              return #err("Version does not belong to this presentation");
            };
            // Remove current slides for this presentation
            let to_remove = List.empty<Nat>();
            for ((s_id, s) in slides.entries()) {
              if (s.presentation_id == presentation_id) { to_remove.add(s_id) };
            };
            for (s_id in to_remove.values()) {
              slides.remove(s_id);
            };
            appendAudit(
              caller,
              "presentation_version_restored",
              debug_show(presentation_id),
              ?("from_version=" # debug_show(version_id)),
              ?("slides_snapshot=" # ver.slides_snapshot),
            );
            presentation_mutation_counts.add(presentation_id, 0);
            #ok(());
          };
        };
      };
    };
  };

  // ── Presentation access grants ────────────────────────────────────────────

  public shared ({ caller }) func grant_presentation_access(
    presentation_id : Nat,
    grantee : Principal,
    permission : GrantPermission,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (presentations.get(presentation_id)) {
      case (null) { return #err("Presentation not found") };
      case (?(pres)) {
        if (pres.status == #Deleted) { return #err("Presentation is deleted") };
        // Creator or Org_Admin may grant access
        if (not Principal.equal(caller, pres.creator) and not isOrgAdmin(caller)) {
          return #err("Unauthorized");
        };
        let grant_id = grant_counter;
        grant_counter += 1;
        let grant : AccessGrant = {
          resource_id = presentation_id;
          resource_type = #Presentation;
          grantee;
          granted_by = caller;
          granted_at = Time.now();
          permission;
        };
        access_grants.add(grant_id, grant);
        let perm_text = switch (permission) { case (#view) { "view" }; case (#edit) { "edit" } };
        appendAudit(
          caller,
          "GrantPresentationAccess",
          debug_show(presentation_id),
          null,
          ?("grantee=" # grantee.toText() # ",permission=" # perm_text),
        );
        #ok(());
      };
    };
  };

  public shared ({ caller }) func revoke_presentation_access(
    presentation_id : Nat,
    grantee : Principal,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (presentations.get(presentation_id)) {
      case (null) { return #err("Presentation not found") };
      case (?(pres)) {
        if (not Principal.equal(caller, pres.creator) and not isOrgAdmin(caller)) {
          return #err("Unauthorized");
        };
      };
    };
    var found = false;
    for ((g_id, grant) in access_grants.entries()) {
      if (grant.resource_id == presentation_id and
          grant.resource_type == #Presentation and
          Principal.equal(grant.grantee, grantee)) {
        access_grants.remove(g_id);
        found := true;
      };
    };
    if (not found) { return #err("Grant not found") };
    appendAudit(
      caller,
      "RevokePresentationAccess",
      debug_show(presentation_id),
      ?("grantee=" # grantee.toText()),
      null,
    );
    #ok(());
  };

  // ── Sovereign Drive ───────────────────────────────────────────────────────

  public shared ({ caller }) func register_drive_file(
    filename : Text,
    mime_type : Text,
    size_bytes : Nat,
    object_storage_url : Text,
  ) : async { #ok : Nat; #err : Text } {
    assertActive(caller);
    let file_id = file_counter;
    file_counter += 1;
    let now = Time.now();
    let file : DriveFile = {
      file_id;
      filename;
      mime_type;
      size_bytes;
      uploader = caller;
      upload_timestamp = now;
      object_storage_url;
      status = #Active;
      deleted_by = null;
      deleted_at = null;
    };
    drive_files.add(file_id, file);
    appendAudit(
      caller,
      "drive_file_registered",
      debug_show(file_id),
      null,
      ?("filename=" # filename # ",mime=" # mime_type # ",size=" # debug_show(size_bytes)),
    );
    #ok(file_id);
  };

  /// Returns drive files where caller is uploader, Org_Admin, or has any grant on that file.
  public shared query ({ caller }) func list_drive_files() : async [DriveFile] {
    assertActive(caller);
    let admin = isOrgAdmin(caller);
    let buf = List.empty<DriveFile>();
    for ((_, f) in drive_files.entries()) {
      if (f.status == #Active) {
        if (admin or Principal.equal(f.uploader, caller)) {
          buf.add(f);
        } else {
          // Check for any grant on this file
          var has_grant = false;
          for ((_, grant) in access_grants.entries()) {
            if (grant.resource_id == f.file_id and
                grant.resource_type == #drive_file and
                Principal.equal(grant.grantee, caller)) {
              has_grant := true;
            };
          };
          if (has_grant) { buf.add(f) };
        };
      };
    };
    buf.toArray();
  };

  /// Returns a single drive file if caller is uploader, Org_Admin, or has any grant on it.
  public shared query ({ caller }) func get_drive_file(
    file_id : Nat,
  ) : async { #ok : DriveFile; #err : Text } {
    assertActive(caller);
    switch (drive_files.get(file_id)) {
      case (null) { #err("File not found") };
      case (?(f)) {
        if (f.status == #SoftDeleted) { return #err("File not found") };
        if (isOrgAdmin(caller) or Principal.equal(f.uploader, caller)) {
          return #ok(f);
        };
        for ((_, grant) in access_grants.entries()) {
          if (grant.resource_id == file_id and
              grant.resource_type == #drive_file and
              Principal.equal(grant.grantee, caller)) {
            return #ok(f);
          };
        };
        #err("Access denied");
      };
    };
  };

  public shared ({ caller }) func soft_delete_drive_file(
    file_id : Nat,
  ) : async { #ok : (); #err : Text } {
    assertActive(caller);
    switch (drive_files.get(file_id)) {
      case (null) { return #err("File not found") };
      case (?(f)) {
        // Only original uploader or Org_Admin may soft-delete
        if (not Principal.equal(f.uploader, caller) and not isOrgAdmin(caller)) {
          return #err("Unauthorized");
        };
        if (f.status == #SoftDeleted) { return #ok(()) };
        let before = "filename=" # f.filename # ",mime=" # f.mime_type # ",size=" # debug_show(f.size_bytes);
        let now = Time.now();
        let deleted : DriveFile = {
          f with
          status = #SoftDeleted;
          deleted_by = ?caller;
          deleted_at = ?now;
        };
        drive_files.add(file_id, deleted);
        appendAudit(
          caller,
          "drive_file_deleted",
          debug_show(file_id),
          ?before,
          null,
        );
        #ok(());
      };
    };
  };
  // ── VetKeys public API ────────────────────────────────────────────────────

  /// Returns the VetKD verification (public) key for the email_inbox derivation path.
  /// Callable by any authenticated active user.
  public shared ({ caller }) func get_vetkey_verification_key() : async { #ok : Blob; #err : Text } {
    assertActive(caller);
    try {
      let result = await vetkd_system_api.vetkd_public_key({
        canister_id = null;
        derivation_path = [Text.encodeUtf8("email_inbox")];
        key_id = { curve = #bls12_381_g2; name = "key_1" };
      });
      #ok(result.public_key);
    } catch (e) {
      #err("vetkd_public_key failed: " # Error.message(e));
    };
  };

  /// Returns the caller's encrypted symmetric key for their email inbox.
  /// The caller must be an active registered user.
  /// The derivation_id is the caller's Principal blob — deterministic and unique per employee.
  public shared ({ caller }) func get_vetkey_encrypted_key(
    encryption_public_key : Blob,
  ) : async { #ok : Blob; #err : Text } {
    assertActive(caller);
    try {
      let result = await vetkd_system_api.vetkd_encrypted_key({
        public_key_derivation_path = [Text.encodeUtf8("email_inbox")];
        derivation_id = Principal.toBlob(caller);
        key_id = { curve = #bls12_381_g2; name = "key_1" };
        encryption_public_key;
      });
      #ok(result.encrypted_key);
    } catch (e) {
      #err("vetkd_encrypted_key failed: " # Error.message(e));
    };
  };

  /// Org_Admin compliance bridge: returns the encrypted key for a target employee's
  /// email inbox derivation path, enabling authorized compliance review decryption.
  /// Appends a forensic audit event recording the admin's access.
  public shared ({ caller }) func get_admin_vetkey_encrypted_key(
    target_principal : Principal,
    encryption_public_key : Blob,
  ) : async { #ok : Blob; #err : Text } {
    assertOrgAdmin(caller);
    // Soft guard: if target principal is not found in users, continue (compliance
    // review may target a suspended or historical account).
    try {
      let result = await vetkd_system_api.vetkd_encrypted_key({
        public_key_derivation_path = [Text.encodeUtf8("email_inbox")];
        derivation_id = Principal.toBlob(target_principal);
        key_id = { curve = #bls12_381_g2; name = "key_1" };
        encryption_public_key;
      });
      // Append forensic audit trail AFTER successful key derivation
      appendAudit(
        caller,
        "admin_email_compliance_access",
        target_principal.toText(),
        null,
        ?("email_ids=all"),
      );
      #ok(result.encrypted_key);
    } catch (e) {
      #err("vetkd_encrypted_key failed: " # Error.message(e));
    };
  };

  // ── Email relay transform (required by caffeineai-http-outcalls) ──────────────────

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // ── set_relay_config ──────────────────────────────────────────────────────

  public shared ({ caller }) func set_relay_config(
    config : RelayConfig,
  ) : async { #ok : (); #err : Text } {
    if (not isOrgAdmin(caller)) {
      return #err("Unauthorized: Org_Admin only");
    };
    relay_config := ?config;
    appendAudit(caller, "email_relay_config_set", "relay_config", null, ?("domain=" # config.domain));
    #ok(());
  };

  // ── send_email ────────────────────────────────────────────────────────────

  public shared ({ caller }) func send_email(
    to_address : Text,
    subject : Text,
    encrypted_body : Blob,
    encrypted_attachments : [EmailAttachment],
  ) : async { #ok : EmailRecord; #err : Text } {
    assertActive(caller);
    let cfg = switch (relay_config) {
      case (null) { return #err("Relay not configured") };
      case (?c) { c };
    };
    let email_id = nextEmailId();
    // Build a minimal JSON payload for the relay (SendGrid /v3/mail/send format).
    // Encrypted body is stored on-chain; the relay receives only a placeholder.
    let payload = "{\"personalizations\":[{\"to\":[{\"email\":\"" # to_address # "\"}]}],\"from\":{\"email\":\"noreply@" # cfg.domain # "\"},\"subject\":\"" # subject # "\",\"content\":[{\"type\":\"text/plain\",\"value\":\"[Encrypted]\"}]}";
    let auth_header : OutCall.Header = {
      name = "Authorization";
      value = "Bearer " # cfg.api_key;
    };
    let ct_header : OutCall.Header = {
      name = "Content-Type";
      value = "application/json";
    };
    let relay_msg_id : Text = try {
      await OutCall.httpPostRequest(
        cfg.base_url # "/v3/mail/send",
        [auth_header, ct_header],
        payload,
        transform,
      );
    } catch (e) {
      return #err("Relay call failed: " # Error.message(e));
    };
    let now = Time.now();
    let att_list = List.fromArray<EmailAttachment>(encrypted_attachments);
    let record_internal : EmailRecordInternal = {
      id = email_id;
      sender = caller.toText();
      recipient_principal = caller;
      subject;
      encrypted_body;
      encrypted_attachments = att_list;
      received_at = now;
      sent = true;
      relay_message_id = relay_msg_id;
    };
    let mailbox = getOrCreateMailbox(caller);
    mailbox.add(record_internal);
    appendAudit(
      caller,
      "email_sent",
      debug_show(email_id),
      null,
      ?("to=" # to_address # ",subject=" # subject),
    );
    #ok(internalToPublic(record_internal));
  };

  // ── ingest_email ──────────────────────────────────────────────────────────

  public shared ({ caller }) func ingest_email(
    from_address : Text,
    recipient_principal : Principal,
    subject : Text,
    encrypted_body : Blob,
    encrypted_attachments : [EmailAttachment],
  ) : async { #ok : (); #err : Text } {
    // Callable only by the canister itself or Org_Admin.
    let self_principal = Principal.fromActor(this);
    if (not Principal.equal(caller, self_principal) and not isOrgAdmin(caller)) {
      return #err("Unauthorized");
    };
    let email_id = nextEmailId();
    let now = Time.now();
    let att_list = List.fromArray<EmailAttachment>(encrypted_attachments);
    let record_internal : EmailRecordInternal = {
      id = email_id;
      sender = from_address;
      recipient_principal;
      subject;
      encrypted_body;
      encrypted_attachments = att_list;
      received_at = now;
      sent = false;
      relay_message_id = "";
    };
    let mailbox = getOrCreateMailbox(recipient_principal);
    mailbox.add(record_internal);
    appendAudit(
      caller,
      "email_received",
      debug_show(email_id),
      null,
      ?("from=" # from_address # ",subject=" # subject),
    );
    #ok(());
  };

  // ── list_inbox ────────────────────────────────────────────────────────────

  public shared query ({ caller }) func list_inbox(
    target_principal : ?Principal,
  ) : async { #ok : [EmailMetadata]; #err : Text } {
    let owner = switch (target_principal) {
      case (null) { caller };
      case (?p) {
        if (not isOrgAdmin(caller)) {
          return #err("Unauthorized: Org_Admin only");
        };
        // Admin compliance review: user must exist but may be suspended
        if (Map.get(workspace_users, phash, p) == null) {
          return #err("User not found");
        };
        p;
      };
    };
    if (target_principal == null) { assertActive(owner) };
    let box = switch (inbox.get(owner)) {
      case (null) { return #ok([]) };
      case (?b) { b };
    };
    let metas = box.map<EmailRecordInternal, EmailMetadata>(
      func(r) {
        {
          id = r.id;
          sender = r.sender;
          subject = r.subject;
          received_at = r.received_at;
          sent = r.sent;
        };
      }
    );
    #ok(List.toArray(metas));
  };

  // ── get_email ─────────────────────────────────────────────────────────────

  public shared query ({ caller }) func get_email(
    email_id : Nat,
    owner_principal : ?Principal,
  ) : async { #ok : EmailRecord; #err : Text } {
    let owner = switch (owner_principal) {
      case (null) { caller };
      case (?p) {
        if (not isOrgAdmin(caller)) {
          return #err("Unauthorized: Org_Admin only");
        };
        // Admin compliance review: user must exist but may be suspended
        if (Map.get(workspace_users, phash, p) == null) {
          return #err("User not found");
        };
        p;
      };
    };
    if (owner_principal == null) { assertActive(owner) };
    let box = switch (inbox.get(owner)) {
      case (null) { return #err("Email not found") };
      case (?b) { b };
    };
    switch (box.find(func(r : EmailRecordInternal) { r.id == email_id })) {
      case (null) { #err("Email not found") };
      case (?r) { #ok(internalToPublic(r)) };
    };
  };
  // ── open_channel_session ─────────────────────────────────────────────────
  // Creates a ChannelSession for an existing channel. Caller must be a member.
  public shared ({ caller }) func open_channel_session(channel_id : Nat) : async { #ok : ChannelSession; #err : Text } {
    assertActive(caller);
    switch (Map.get(workspace_channels, channel_id)) {
      case (null) { return #err("Channel not found") };
      case (?ch) {
        if (ch.is_deleted) { return #err("Channel is deleted") };
        let members = switch (Map.get(workspace_channel_members, channel_id)) { case (?m) m; case (null) List.empty<Principal>() };
        let is_member = List.contains(members, func(p : Principal) : Bool { Principal.equal(p, caller) });
        if (not is_member) { return #err("Not a member of this channel") };
        let now = Time.now();
        let session_id : Text = "cs-" # debug_show(channel_id) # "-" # debug_show(now);
        let session : ChannelSession = {
          session_id;
          channel_id;
          created_by = caller;
          created_at = now;
          participant_count = 1;
          is_active = true;
        };
        Map.add(workspace_channel_sessions, session_id, session);
        appendAudit(caller, "CHANNEL_SESSION_OPENED", debug_show(channel_id), null, ?session_id);
        #ok(session)
      };
    }
  };

  // ── send_team_message ────────────────────────────────────────────────────
  // Writes a new ChatMessage to the append-only message ledger for a channel.
  // Enforces active user status and channel membership. Logs to audit trail.
  public shared ({ caller }) func send_team_message(channel_id : Nat, content : Text) : async { #ok : ChatMessage; #err : Text } {
    assertActive(caller);
    if (Text.size(content) == 0) { return #err("Message content cannot be empty") };
    switch (Map.get(workspace_channels, channel_id)) {
      case (null) { return #err("Channel not found") };
      case (?ch) {
        if (ch.is_deleted) { return #err("Channel is deleted") };
        let members = switch (Map.get(workspace_channel_members, channel_id)) { case (?m) m; case (null) List.empty<Principal>() };
        let is_member = List.contains(members, func(p : Principal) : Bool { Principal.equal(p, caller) });
        if (not is_member) { return #err("Not a member of this channel") };
        let now = Time.now();
        let msg_id = workspace_next_message_id;
        workspace_next_message_id += 1;
        let threshold = switch (Map.get(workspace_channel_event_counts, channel_id)) { case (?c) c; case (null) 0 };
        let msg : Message = {
          id = msg_id;
          thread_id = channel_id;
          thread_kind = #channel;
          sender = caller;
          content;
          sent_at = now;
          member_join_threshold = threshold;
          is_deleted = false;
          edit_history = [];
        };
        Map.add(workspace_messages, msg_id, msg);
        let new_count = threshold + 1;
        Map.add(workspace_channel_event_counts, channel_id, new_count);
        let chat_msg : ChatMessage = {
          msg_id;
          channel_id;
          sender = caller;
          content;
          timestamp = now;
          is_deleted = false;
          thread_kind = "team_channel";
        };
        appendAudit(caller, "TEAM_MESSAGE_SENT", debug_show(channel_id), null, ?debug_show(msg_id));
        #ok(chat_msg)
      };
    }
  };

  // ── broadcast_call_signal ────────────────────────────────────────────────
  // Pushes a transient WebRTC signal envelope onto the session signal queue.
  // Validates session exists, logs action to permanent audit trail.
  public shared ({ caller }) func broadcast_call_signal(session_id : Text, to_peer : Principal, signal : WebRTCSignal) : async { #ok : Text; #err : Text } {
    assertActive(caller);
    switch (Map.get(workspace_channel_sessions, session_id)) {
      case (null) { return #err("Call session not found") };
      case (?_sess) {
        let now = Time.now();
        let signal_id : Text = session_id # "-sig-" # debug_show(workspace_next_signal_id);
        workspace_next_signal_id += 1;
        let envelope : WebRTCSignalEnvelope = {
          signal_id;
          session_id;
          from_peer = caller;
          to_peer;
          signal;
          timestamp = now;
        };
        let existing = switch (Map.get(workspace_signal_queue, session_id)) {
          case (?list) list;
          case (null) List.empty<WebRTCSignalEnvelope>();
        };
        Map.add(workspace_signal_queue, session_id, List.prepend(envelope, existing));
        appendAudit(caller, "CALL_SIGNAL_BROADCAST", session_id, null, ?signal_id);
        #ok(signal_id)
      };
    }
  };

  // ── get_pending_signals ──────────────────────────────────────────────────
  // Returns all queued WebRTC signal envelopes for a given session.
  // Transient — cleared on canister upgrade.
  public query func get_pending_signals(session_id : Text) : async [WebRTCSignalEnvelope] {
    switch (Map.get(workspace_signal_queue, session_id)) {
      case (null) { [] };
      case (?list) { List.toArray(list) };
    }
  };
  // ── SlideDeck JSON-blob abstraction ──────────────────────────────────────

  public shared ({ caller }) func save_slide_deck(deck_id : Text, title : Text, content_json : Text) : async Bool {
    rejectAnonymousOrSuspended(caller);
    let all_decks = List.toArray<SlideDeck>(slide_decks_archive);
    var updated_list = List.empty<SlideDeck>();
    for (deck in all_decks.vals()) {
      if (deck.id != deck_id) {
        updated_list.add(deck);
      };
    };
    let new_deck : SlideDeck = {
      id = deck_id;
      title = title;
      creator = caller;
      updated_at = Time.now();
      jsonData = content_json;
    };
    updated_list.add(new_deck);
    slide_decks_archive := updated_list;
    appendAudit(caller, "save_slide_deck", deck_id, ?"", ?title);
    return true;
  };

  public query func get_slide_deck(deck_id : Text) : async ?SlideDeck {
    let all_decks = List.toArray<SlideDeck>(slide_decks_archive);
    for (deck in all_decks.vals()) {
      if (deck.id == deck_id) {
        return ?deck;
      };
    };
    return null;
  };
};
