import Map "mo:core/Map";
import List "mo:core/List";

// Migration 20260611_000000 — AllowedPrincipals
// Adds one new stable field to workspace.mo:
//   allowed_principals : Map.Map<Principal, AllowedEntry>  (new, initialized empty)
// OldActor = NewActor of 20260609_100000_SlideDeckArchive.
module {

  // ── Inlined sub-types (no project imports allowed) ────────────────────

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

  type UserRole = { #Org_Admin; #Standard_User; #Guest };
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
    is_deleted : Bool;
    edit_history : [Text];
  };

  type Reaction = {
    reactor : Principal;
    emoji : Text;
    timestamp : Int;
  };

  type GuestToken = {
    token_id : Text;
    call_session_id : Text;
    channel_id : ?Nat;
    created_by : Principal;
    created_at : Int;
    expires_at : Int;
    is_active : Bool;
  };

  type CallRecord = {
    id : Nat;
    caller : Principal;
    callee : Principal;
    started_at : Int;
    ended_at : Int;
    duration_seconds : Nat;
  };

  type ChannelSession = {
    session_id : Text;
    channel_id : Nat;
    created_by : Principal;
    created_at : Int;
    participant_count : Nat;
    is_active : Bool;
  };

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

  type ResourceType = { #Doc; #Sheet; #Presentation; #drive_file };

  type AccessGrant = {
    resource_id : Nat;
    resource_type : ResourceType;
    grantee : Principal;
    granted_by : Principal;
    granted_at : Int;
    permission : { #view; #edit };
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

  type EmailAttachment = {
    filename : Text;
    encrypted_data : Blob;
  };

  type EmailRecord = {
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

  type RelayConfig = {
    api_key : Text;
    domain : Text;
    base_url : Text;
  };

  type SlideDeck = {
    id : Text;
    title : Text;
    creator : Principal;
    updated_at : Int;
    jsonData : Text;
  };

  // ── New type added in this migration ────────────────────────────────────

  type AllowedEntry = {
    principal : Principal;
    added_by : Principal;
    added_at : Int;
  };

  // ── Migration chain types ──────────────────────────────────────────────

  // OldActor = NewActor of 20260609_100000_SlideDeckArchive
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
    workspace_message_reactions : Map.Map<Nat, List.List<Reaction>>;
    workspace_channel_event_counts : Map.Map<Nat, Nat>;
    workspace_guest_tokens : Map.Map<Text, GuestToken>;
    workspace_channel_sessions : Map.Map<Text, ChannelSession>;
    var workspace_next_signal_id : Nat;
    documents : Map.Map<Nat, Document>;
    access_grants : Map.Map<Nat, AccessGrant>;
    doc_versions : Map.Map<Nat, DocumentVersion>;
    var doc_counter : Nat;
    var grant_counter : Nat;
    var doc_version_counter : Nat;
    sheets : Map.Map<Nat, Sheet>;
    sheet_cells : Map.Map<(Nat, Nat), CellRecord>;
    sheet_versions : Map.Map<Nat, SheetVersion>;
    var sheet_counter : Nat;
    var sheet_version_counter : Nat;
    presentations : Map.Map<Nat, Presentation>;
    slides : Map.Map<Nat, Slide>;
    presentation_versions : Map.Map<Nat, PresentationVersion>;
    var presentation_counter : Nat;
    var slide_counter : Nat;
    var presentation_version_counter : Nat;
    drive_files : Map.Map<Nat, DriveFile>;
    var file_counter : Nat;
    doc_mutation_counts : Map.Map<Nat, Nat>;
    sheet_mutation_counts : Map.Map<Nat, Nat>;
    presentation_mutation_counts : Map.Map<Nat, Nat>;
    inbox : Map.Map<Principal, List.List<EmailRecord>>;
    var email_counter : Nat;
    var relay_config : ?RelayConfig;
    slide_decks_archive : List.List<SlideDeck>;
  };

  // NewActor = every stable field in workspace.mo after the AllowedPrincipals build.
  // Changes vs OldActor:
  //   + allowed_principals : Map.Map<Principal, AllowedEntry>  (new, initialized empty)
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
    workspace_message_reactions : Map.Map<Nat, List.List<Reaction>>;
    workspace_channel_event_counts : Map.Map<Nat, Nat>;
    workspace_guest_tokens : Map.Map<Text, GuestToken>;
    workspace_channel_sessions : Map.Map<Text, ChannelSession>;
    var workspace_next_signal_id : Nat;
    documents : Map.Map<Nat, Document>;
    access_grants : Map.Map<Nat, AccessGrant>;
    doc_versions : Map.Map<Nat, DocumentVersion>;
    var doc_counter : Nat;
    var grant_counter : Nat;
    var doc_version_counter : Nat;
    sheets : Map.Map<Nat, Sheet>;
    sheet_cells : Map.Map<(Nat, Nat), CellRecord>;
    sheet_versions : Map.Map<Nat, SheetVersion>;
    var sheet_counter : Nat;
    var sheet_version_counter : Nat;
    presentations : Map.Map<Nat, Presentation>;
    slides : Map.Map<Nat, Slide>;
    presentation_versions : Map.Map<Nat, PresentationVersion>;
    var presentation_counter : Nat;
    var slide_counter : Nat;
    var presentation_version_counter : Nat;
    drive_files : Map.Map<Nat, DriveFile>;
    var file_counter : Nat;
    doc_mutation_counts : Map.Map<Nat, Nat>;
    sheet_mutation_counts : Map.Map<Nat, Nat>;
    presentation_mutation_counts : Map.Map<Nat, Nat>;
    inbox : Map.Map<Principal, List.List<EmailRecord>>;
    var email_counter : Nat;
    var relay_config : ?RelayConfig;
    slide_decks_archive : List.List<SlideDeck>;
    allowed_principals : Map.Map<Principal, AllowedEntry>;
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
      workspace_message_reactions = old.workspace_message_reactions;
      workspace_channel_event_counts = old.workspace_channel_event_counts;
      workspace_guest_tokens = old.workspace_guest_tokens;
      workspace_channel_sessions = old.workspace_channel_sessions;
      var workspace_next_signal_id = old.workspace_next_signal_id;
      documents = old.documents;
      access_grants = old.access_grants;
      doc_versions = old.doc_versions;
      var doc_counter = old.doc_counter;
      var grant_counter = old.grant_counter;
      var doc_version_counter = old.doc_version_counter;
      sheets = old.sheets;
      sheet_cells = old.sheet_cells;
      sheet_versions = old.sheet_versions;
      var sheet_counter = old.sheet_counter;
      var sheet_version_counter = old.sheet_version_counter;
      presentations = old.presentations;
      slides = old.slides;
      presentation_versions = old.presentation_versions;
      var presentation_counter = old.presentation_counter;
      var slide_counter = old.slide_counter;
      var presentation_version_counter = old.presentation_version_counter;
      drive_files = old.drive_files;
      var file_counter = old.file_counter;
      doc_mutation_counts = old.doc_mutation_counts;
      sheet_mutation_counts = old.sheet_mutation_counts;
      presentation_mutation_counts = old.presentation_mutation_counts;
      inbox = old.inbox;
      var email_counter = old.email_counter;
      var relay_config = old.relay_config;
      slide_decks_archive = old.slide_decks_archive;
      allowed_principals = Map.empty<Principal, AllowedEntry>();
    };
  };
};
