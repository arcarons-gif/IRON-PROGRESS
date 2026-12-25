# Storage safety — P0 (#2)

Static review of js/storage.js at blob 6aa1fa8f6dcfbfb8ad6bdbda3fb1e5a3505aa250.

## Findings
- restoreBackup clears kv and photos before import completes; validation is shallow.
- flushLocal clears dirty names before successful writes; errors are swallowed and lastSave advances.
- flushCloud clears the queue and breaks on failure, losing unprocessed names.
- sync replaces entire shards by timestamp, risking concurrent edit loss.
- IndexedDB fallback is volatile memory; photos are local only.
- cloudInit depends on window.claude; standalone migration must not assume cloud access.

## Release gates
1. Export and verify complete legacy backup including photos; retain original independently.
2. Validate schema and all records before writes. Stage restore in a single IndexedDB transaction across both stores; abort on error. Keep previous snapshot until verified.
3. Preserve dirty queues on failure; expose persistence errors. Serialize writes.
4. Disable destructive cross-device conflict resolution until record-level merge and explicit conflict handling are tested.
5. Test legacy backup import, failed transaction rollback, quota errors, concurrent edits, offline restart, photo integrity and cross-origin native import with synthetic fixtures.
6. Never send real user data to repository. Keep main unchanged until tests and migration rehearsal pass.

No runtime fixes or device tests performed by this document.
