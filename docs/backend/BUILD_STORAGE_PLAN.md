# Build Storage Plan

Status:

- draft only
- no storage buckets created
- no uploads authorized

## Goal

Define the attachment and storage shape now so Build can move to a real backend later without rethinking documents, photos, approvals, and closeout packets.

## Draft Bucket Plan

| Bucket key | Intended contents | Visibility draft | Notes |
| --- | --- | --- | --- |
| `client-files` | contracts, owner approvals, billing backup, client-facing packets | private | default for sensitive owner files |
| `project-files` | plans, permits, invoices, receipts, selections, shared project docs | workspace | visible by internal role rules |
| `field-photos` | daily log photos, punch photos, field progress photos | workspace | keep field evidence separated from office docs |
| `closeout-files` | warranties, manuals, turnover packets, signed completion docs, warranty issue proof | owner-share | may later support controlled owner sharing |
| `vendor-files` | COIs, licenses, signed trade agreements, waivers, and partner packets | private | keep partner compliance and agreement records separate from general project docs |

## Draft Path Patterns

- `client-files`: `{workspace_id}/clients/{client_id}/{document_category}/{file_name}`
- `project-files`: `{workspace_id}/projects/{project_id}/{source_type}/{file_name}`
- `field-photos`: `{workspace_id}/projects/{project_id}/field-photos/{record_id}/{file_name}`
- `closeout-files`: `{workspace_id}/projects/{project_id}/closeout/{section}/{file_name}`
- `vendor-files`: `{workspace_id}/vendors/{vendor_id}/{document_category}/{file_name}`

## Attachment Metadata Plan

Storage should never be the only source of truth.

Draft metadata expectations:

- workspace id
- bucket key
- storage path
- file type
- linked client id when applicable
- linked project id when applicable
- source type
- source record id
- linked rollup visibility
- document category
- criticality
- readiness status
- signed / finance-sensitive / permit-sensitive flags
- uploaded by
- uploaded at
- visibility draft
- visibility event posture
- archive status
- last access / share review timestamp later

## File-Attachment Strategy

Documents should support:

- client-level attachments
- project-level attachments
- vendor-level compliance and agreement attachments
- parent-child linkage from permits, inspections, change orders, punch items, selections, logs, and closeout
- permit and inspection files should stay attached to the originating compliance record first, then remain visible in the broader project hub without duplicating the underlying file object
- change-order files should stay attached to the originating scope record first, then remain visible in project, client, and finance-adjacent views without duplicating the underlying file object
- punch photos and proof files should stay attached to the originating punch record first, then remain visible in project and closeout rollups without duplicating the underlying object
- warranty issue proof should stay attached to the originating closeout or warranty issue record first, then remain visible in project and owner-packet rollups without duplicating the underlying object
- daily-log photo and file metadata should surface in the log detail first, then remain visible in the broader project hub without duplicating the underlying object
- communication workflows should reference the originating packet, invoice, permit, change order, or closeout file metadata instead of creating a duplicate communication-specific binary object
- document access events should reference the originating document metadata and visibility posture instead of creating a duplicate document-sharing object
- project-visible rollup behavior without duplicating the binary object itself
- preview/detail workflows driven from metadata first, with storage only supplying the file payload later

## Not Allowed Yet

- real storage buckets
- remote uploads
- signed URL generation
- public bucket exposure
- Volt bucket reuse

## What Still Waits On A Real Build Backend

- actual bucket creation
- final MIME and size constraints
- signed URL TTL rules
- owner-share download rules
- attachment retention policy
- delete/archive behavior
- storage lifecycle jobs

## Bottom Line

Build should stay metadata-first in local mode now, then plug real storage in later behind the same attachment and partner-packet model.
