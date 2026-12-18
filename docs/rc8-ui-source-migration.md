# rc.8 local source migration

- The checked-in source is the authority. The unpacked Edge folder remains separate and is not a build target.
- SDK: shared workspace channel cards, creation dialog, repository grid sizing, font presets, linked search policy, locate highlighting.
- Ported: GitHub/Bili sidebar channels and source switch, My Repos groups, trend cards, Star search scopes, repository location, compact creation forms, legacy group readback/backup, local batch undo, workspace visibility, home startup/placement, menu typography and toast progress removal.
- Recheck in a disposable Chromium profile: nested repository location and return; group migration preserving membership; all three UI entry points; edit mode remove, cancel and save; Bili private/public create. No real Star write should be used for validation.
- Keep unported parity visible: per-module window/loading visuals and exact secondary menu text still need comparison to the unpacked reference. Main UI, background and sandbox can be built independently of the office bundle; don't replace the live extension with a partial build.
