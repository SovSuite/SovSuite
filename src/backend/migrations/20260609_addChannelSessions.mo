// Workspace canister migrations have been moved to migrations-workspace/.
// This file is a no-op migration for the main.mo canister chain.
// main.mo has no workspace_* stable fields — this migration is identity.
module {

  type OldActor = {};
  type NewActor = {};

  public func migration(_ : OldActor) : NewActor {
    {};
  };
};
