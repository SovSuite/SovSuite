import Map "mo:core/Map";
import List "mo:core/List";

// Migration for workspace.mo — ProductivityModules.
// Adds stable storage for Sovereign Docs, Sovereign Sheets, Sovereign Slides,
// and Sovereign Drive (file manager). Monotonic counters for each domain are
// also introduced here. All new fields are initialized to empty collections
// or zero. Existing fields are carried forward unchanged.
module {

  // ── Shared sub-types (inlined; no project imports allowed) ───────────────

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

  type UserRole = { #Org_Admin; #Standard_User };
  type UserStatus = { #Invited; #Active; #Suspended };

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

  type ChannelVisibility = { #public_; #private_ };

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

  type MessageThreadKind = { #channel; #dm };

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

  // ── New types (Prompt 4) ─────────────────────────────────────────────────

  type DocumentStatus = { #Active; #Deleted };

  type Document = {
    doc_id : Nat;
    title : Text;
    content_json : Text;
    status : DocumentStatus;
    creator : Principal;
    last_editor : Principal;
    last_modified : Int;
    created_at : Int;
  };

  type ResourceType = { #Doc; #Sheet; #Presentation };

  type AccessGrant = {
    resource_id : Nat;
    resource_type : ResourceType;
    grantee : Principal;
    granted_by : Principal;
    granted_at : Int;
  };

  type DocumentVersion = {
    version_id : Nat;
    doc_id : Nat;
    content_snapshot : Text;
    editor : Principal;
    snapshot_at : Int;
    change_summary : Text;
  };

  type SheetStatus = { #Active; #Deleted };

  type Sheet = {
    sheet_id : Nat;
    title : Text;
    status : SheetStatus;
    creator : Principal;
    last_editor : Principal;
    last_modified : Int;
    created_at : Int;
  };

  type CellRecord = {
    row : Nat;
    col : Nat;
    raw_value : Text;
    formula : Text;
    display_value : Text;
    last_editor : Principal;
    updated_at : Int;
  };

  type SheetVersion = {
    version_id : Nat;
    sheet_id : Nat;
    cells_snapshot : Text;
    layout_snapshot : Text;
    editor : Principal;
    snapshot_at : Int;
  };

  type PresentationStatus = { #Active; #Deleted };

  type Presentation = {
    presentation_id : Nat;
    title : Text;
    status : PresentationStatus;
    creator : Principal;
    last_editor : Principal;
    last_modified : Int;
    created_at : Int;
  };

  type Slide = {
    slide_id : Nat;
    presentation_id : Nat;
    slide_order : Nat;
    title_text : Text;
    body_text : Text;
    media_url : Text;
    last_editor : Principal;
    updated_at : Int;
  };

  type PresentationVersion = {
    version_id : Nat;
    presentation_id : Nat;
    slides_snapshot : Text;
    editor : Principal;
    snapshot_at : Int;
  };

  type DriveFileStatus = { #Active; #SoftDeleted };

  type DriveFile = {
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

  // ── Migration chain ───────────────────────────────────────────────────────

  // OldActor = NewActor of preceding migration (20260608_000003_ChannelPermissions).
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

  // NewActor = every stable field in workspace.mo after this prompt (old + new).
  type NewActor = {
    // ── Carried-forward fields ───────────────────────────────────────────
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
    // ── New Docs fields ──────────────────────────────────────────────────
    documents : Map.Map<Nat, Document>;
    access_grants : Map.Map<Nat, AccessGrant>;
    doc_versions : Map.Map<Nat, DocumentVersion>;
    var doc_counter : Nat;
    var grant_counter : Nat;
    var doc_version_counter : Nat;
    // ── New Sheets fields ────────────────────────────────────────────────
    sheets : Map.Map<Nat, Sheet>;
    sheet_cells : Map.Map<(Nat, Nat), CellRecord>;
    sheet_versions : Map.Map<Nat, SheetVersion>;
    var sheet_counter : Nat;
    var sheet_version_counter : Nat;
    // ── New Presentations fields ─────────────────────────────────────────
    presentations : Map.Map<Nat, Presentation>;
    slides : Map.Map<Nat, Slide>;
    presentation_versions : Map.Map<Nat, PresentationVersion>;
    var presentation_counter : Nat;
    var slide_counter : Nat;
    var presentation_version_counter : Nat;
    // ── New Drive fields ─────────────────────────────────────────────────
    drive_files : Map.Map<Nat, DriveFile>;
    var file_counter : Nat;
    doc_mutation_counts : Map.Map<Nat, Nat>;
    sheet_mutation_counts : Map.Map<Nat, Nat>;
    presentation_mutation_counts : Map.Map<Nat, Nat>;
  };

  public func migration(old : OldActor) : NewActor {
    {
      // Carry forward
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
      // Initialize new Docs fields
      documents = Map.empty<Nat, Document>();
      access_grants = Map.empty<Nat, AccessGrant>();
      doc_versions = Map.empty<Nat, DocumentVersion>();
      var doc_counter = 0;
      var grant_counter = 0;
      var doc_version_counter = 0;
      // Initialize new Sheets fields
      sheets = Map.empty<Nat, Sheet>();
      sheet_cells = Map.empty<(Nat, Nat), CellRecord>();
      sheet_versions = Map.empty<Nat, SheetVersion>();
      var sheet_counter = 0;
      var sheet_version_counter = 0;
      // Initialize new Presentations fields
      presentations = Map.empty<Nat, Presentation>();
      slides = Map.empty<Nat, Slide>();
      presentation_versions = Map.empty<Nat, PresentationVersion>();
      var presentation_counter = 0;
      var slide_counter = 0;
      var presentation_version_counter = 0;
      // Initialize new Drive fields
      drive_files = Map.empty<Nat, DriveFile>();
      var file_counter = 0;
      doc_mutation_counts = Map.empty<Nat, Nat>();
      sheet_mutation_counts = Map.empty<Nat, Nat>();
      presentation_mutation_counts = Map.empty<Nat, Nat>();
    };
  };
};
