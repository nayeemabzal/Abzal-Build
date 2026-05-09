# DECISIONS — Abzal Build

Architecture and product decision log. Only decisions safely visible in the repo or explicitly stated in repo instructions are listed. Inferences are labeled.

## Product Scope
- **D1. Build is construction operations software, not property management.** No tenant, lease, rent, rental-ops, or maintenance-ticket workflows.
- **D2. Projects and Project Detail are the product center.** The route map, shell navigation, and project workspace components all reinforce project-first work.
- **D3. Volt is reference-only.** Build should adopt the compact operating posture where useful, but no code, env vars, keys, policies, storage setup, or backend runtime should be imported from Volt.

## Architecture
- **D4. React Router SPA with route-level lazy loading.** `src/App.tsx` lazy-loads page modules and uses `Routes`/`Route`.
- **D5. Shared routed shell is canonical.** `src/components/Layout.tsx` owns global app shell behavior; workspace primitives live in `ProjectsWorkspaceLayout.tsx` and `ProjectWorkspaceLayout.tsx`.
- **D6. Default data provider is mock/local.** `BuildDataRuntimeProvider` selects `mock` unless `VITE_BUILD_DATA_PROVIDER=supabase-draft`.
- **D7. Supabase draft is hybrid read-only.** The draft provider overrides workspace, clients, and projects repositories, leaves other modules mock-backed, and declares `supportsWrites: false`.
- **D8. Upload runtime is local recovery, not production storage.** Uploads are staged and recovered locally; remote storage remains blocked until backend enablement.
- **D9. Domain services are sliced by workflow.** `src/lib/services/` separates project, finance, schedule, documents, operations, admin, team, vendor, and communication helpers.

## Product Direction
- **D10. Finance stays inside project flow.** The shell and project workspace keep budget, cost, billing, committed cost, and outcome context tied to projects.
- **D11. Utility surfaces are secondary.** Company workspace, settings, learning, activity, and admin exist, but should not visually or structurally outweigh core project work. *(Inferred from instructions and shell organization.)*
- **D12. Compact workbench UI is the target standard.** Dense rows, status strips, active panes, mode rails, and context rails are preferred over oversized card stacks.
- **D13. Tiering rule is fixed.** Starter, Pro, and Enterprise are self-serve; Custom is managed-only.

## Engineering Posture
- **D14. Incremental passes over broad refactors.** Future work should target one workspace, route family, or flow at a time unless explicitly asked otherwise.
- **D15. Backend claims must match runtime proof.** Do not claim writes, auth, invites, exports, or remote persistence are complete unless code and validation prove it.
- **D16. Growth engine is out-of-band.** `growth-engine/` content is not part of the Vite app runtime. *(Inferred from folder location and no route imports found.)*

## Open / Unknown
- **U1. Exact production backend activation plan is unknown.** Migrations and draft repositories exist, but auth/write rollout is not committed in this context.
- **U2. Formal browser/device support matrix is unknown.**
- **U3. Automated route smoke test coverage is unknown.** Build and TypeScript commands are discoverable; no test script is present in `package.json`.
- **U4. Current mobile completeness is unknown route-by-route unless manually checked in a specific pass.
