# Volt Parity Matrix

Benchmark date: 2026-03-22

Volt reference used: `C:\Users\gtbad\Apps\SparkTrack_Pro` (read-only)

| Volt feature / requirement | Present in Build now? | Quality match to Volt? | Needs shared-core carryover? | Needs Build adaptation? | Priority tier | Notes / recommended action |
| --- | --- | --- | --- | --- | --- | --- |
| App shell, grouped navigation, mobile nav, page-meta ribbon | Partial | Low | Yes | Yes | Tier 1 | Replace the current static sidebar with a Volt-style shell language and grouped Operations / Workspace / System structure. |
| Shared page kit for heroes, sections, stat strips, utility rows, dense cards | No | None | Yes | Minimal | Tier 1 | Build needs a reusable page framework before any page-by-page polish will stick. |
| Dashboard as operational control center | Partial | Low | Yes | Yes | Tier 1 | Build dashboard has breadth, but Volt is more actionable, denser, and more structured around attention, planning, and quick capture. |
| Project queue with saved views, search, focused filters, and operational table rows | Partial | Low | Yes | Yes | Tier 1 | Generalize Volt's queue controls and row patterns, then swap in Build wording and GC-specific fields. |
| Project detail/workspace structure with section kits, inline controls, and stronger workflow organization | Partial | Low-Mid | Yes | Yes | Tier 1 | Build has many tabs already, but it needs Volt-level structure, density, and section discipline. |
| Clients directory with lifecycle controls, financial context, and editing flows | Partial | Low | Yes | Light | Tier 1 | Build has only static cards. Carry over Volt's client management maturity without backend wiring yet. |
| Finance dashboard, collections pipeline, reporting tabs, detail tables, and exports | Partial | Low | Yes | Light | Tier 1 | Build finance is summary-only; Volt's finance surface should be the maturity benchmark. |
| Company-wide document organizer, finder, filters, preview, and protected visibility | Partial | Low | Yes | Light | Tier 1 | Build documents page should become a local-only document hub patterned after Volt's organizer, minus remote storage. |
| Company Workspace surface for branding, defaults, templates, workforce, and billing posture | No | None | Yes | Yes | Tier 1 | This is one of the biggest missing shared-core surfaces in Build. Start local-only. |
| Workspace Team surface for users, employees, roles, access, and seats | No | None | Yes | Yes | Tier 1 | Build has no people/access model. Carry over the structure, but keep it local/mock until a dedicated backend exists. |
| Settings surface with workspace defaults, backup/import tools, and runtime/data tools | Partial | Very low | Yes | Light | Tier 1 | Build settings is still a placeholder. It needs Volt-style tooling depth, even if some actions remain local-only for now. |
| Starter setup / onboarding progress / seeded workflow defaults | No | None | Yes | Yes | Tier 2 | Useful for workspace readiness and maturity, but should follow the shell and core page rebuild. |
| Audit / activity visibility for workspace admins | No | None | Yes | Light | Tier 2 | Build has activity flavor in dashboard data, but no dedicated audit surface or admin timeline. |
| Plan / billing posture, locked states, upgrade prompts, entitlement framing | No | None | Yes | Yes | Tier 2 | Carry over the UI patterns only for now; keep all plan/billing states local and non-transactional. |
| Platform admin / support / overrides / workspace-health console | No | None | Partial | Yes | Tier 2 | Build should prepare for business-platform maturity, but full admin tooling can stay behind shared app parity. |
| Permissions, assigned-work visibility, and route-aware nav gating | No | None | Yes | Yes | Tier 2 | Do not implement live auth yet, but Build should adopt the structural assumption that not every user sees everything. |
| Loading states, empty states, locked states, and premium operational feedback patterns | Partial | Low | Yes | Minimal | Tier 2 | Volt is materially stronger at edge-state UX. Build needs these patterns throughout. |
| Print / export / report surfaces | No | None | Yes | Light | Tier 2 | Important for maturity, but not first before shell, dashboard, queue, and workspace/admin structure. |
| Template system for jobs, invoices, checklists, and communication presets | Minimal | None-Low | Yes | Yes | Tier 2 | Build settings mentions templates, but Volt has real template/admin structure that should be generalized. |
| Communication presets / SMS templates / merge-field-based workflow prompts | No | None | Yes | Yes | Tier 2 | Build needs the structure and content model, even if live sending stays out of scope. |
| Workforce model separating users, employees, and subcontractors | Partial | Very low | Yes | Yes | Tier 2 | Build currently has vendors/subs only. Volt's people model is the stronger foundation. |
| Subcontractor / vendor directory integrated with company workspace and projects | Partial | Low | Partial | Yes | Tier 3 | Build already has a vendors page; later it should be folded into the broader workspace/team model rather than remaining isolated. |
| GC-specific permits, punch, selections, closeout, warranty, and investor-flip variants | Partial | Mid | No | Yes | Tier 3 | Build-specific depth should continue only after the shared-core shell and platform surfaces catch up. |

## Matrix Readout

### Biggest parity misses

1. No shared-core shell or grouped workspace structure
2. No company workspace / team / access surfaces
3. No document hub maturity
4. No finance maturity
5. No client-management maturity
6. No audit or activity-admin surface
7. No plan/billing/locked-state framework
8. No permissions or route gating model
9. No template / communication preset system
10. No admin/platform readiness surface

### Build areas that already help

- construction-domain mock types are richer than the current platform shell
- project detail already contains many GC-specific tabs
- dashboard already tries to cover operational breadth
- vendors / subs, punch, permits, selections, and closeout already exist conceptually

The issue is not lack of concepts. The issue is that the shared-core maturity layer is still missing.
