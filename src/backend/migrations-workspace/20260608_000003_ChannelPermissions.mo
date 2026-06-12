import Map "mo:core/Map";
import List "mo:core/List";

// Migration for workspace.mo — ChannelPermissions adjustment.
// Standard_Users may now create Public channels and self-join them via join_channel.
// No new stable fields were introduced; this is a valid no-op migration to keep
// the migration chain consistent.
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

  type ChannelVisibility = {
    #public_;
    #private_;
  };

  type Channel = {
    id : Nat;
    name : Text;
    description : Text;
    visibility : ChannelVisibility;
    created_by : Principal;
    created_at : Int;
    is_deleted : Bool;
  };

  type DmThread = {
    id : Nat;
    participants : (Principal, Principal);
    created_at : Int;
  };

  type MessageThreadKind = {
    #channel;
    #dm;
  };

  type Message = {
    id : Nat;
    thread_id : Nat;
    thread_kind : MessageThreadKind;
    sender : Principal;
    content : Text;
    sent_at : Int;
    member_join_threshold : Nat;
  };

  type CallRecord = {
    id : Nat;
    caller : Principal;
    callee : Principal;
    started_at : Int;
    ended_at : Int;
    duration_seconds : Nat;
  };

  // ── Migration chain ───────────────────────────────────────────────────────

  // OldActor = NewActor of the preceding migration (20260608_000002_Messaging).
  // No stable state changes in this prompt — access control logic only.
  type OldActor = {
    var workspace_company : ?Company;
    workspace_users : Map.Map<Principal, User>;
    workspace_audit_log : List.List<AuditEvent>;
    var workspace_next_audit_id : Nat;
    workspace_channels : Map.Map<Nat, Channel>;
    workspace_channel_members : Map.Map<Nat, List.List<Principal>>;
    workspace_dm_threads : Map.Map<Nat, DmThread>;
    workspace_messages : Map.Map<Nat, Message>;
    workspace_call_records : List.List<CallRecord>;
    var workspace_next_channel_id : Nat;
    var workspace_next_dm_id : Nat;
    var workspace_next_message_id : Nat;
    var workspace_next_call_record_id : Nat;
  };

  // NewActor is identical — no stable field additions.
  type NewActor = {
    var workspace_company : ?Company;
    workspace_users : Map.Map<Principal, User>;
    workspace_audit_log : List.List<AuditEvent>;
    var workspace_next_audit_id : Nat;
    workspace_channels : Map.Map<Nat, Channel>;
    workspace_channel_members : Map.Map<Nat, List.List<Principal>>;
    workspace_dm_threads : Map.Map<Nat, DmThread>;
    workspace_messages : Map.Map<Nat, Message>;
    workspace_call_records : List.List<CallRecord>;
    var workspace_next_channel_id : Nat;
    var workspace_next_dm_id : Nat;
    var workspace_next_message_id : Nat;
    var workspace_next_call_record_id : Nat;
  };

  public func migration(old : OldActor) : NewActor {
    {
      var workspace_company = old.workspace_company;
      workspace_users = old.workspace_users;
      workspace_audit_log = old.workspace_audit_log;
      var workspace_next_audit_id = old.workspace_next_audit_id;
      workspace_channels = old.workspace_channels;
      workspace_channel_members = old.workspace_channel_members;
      workspace_dm_threads = old.workspace_dm_threads;
      workspace_messages = old.workspace_messages;
      workspace_call_records = old.workspace_call_records;
      var workspace_next_channel_id = old.workspace_next_channel_id;
      var workspace_next_dm_id = old.workspace_next_dm_id;
      var workspace_next_message_id = old.workspace_next_message_id;
      var workspace_next_call_record_id = old.workspace_next_call_record_id;
    };
  };
};
