# UI / Style Gap Report

Audit date: 2026-03-22

Benchmark: shared-core UI quality in read-only Abzal Volt

## Overall Verdict

Abzal Build does not yet visually match Volt at the shared-core platform level.

Build is directionally correct in tone:

- clean
- bright
- operational
- card-based

But it is still visibly behind Volt in:

- shell maturity
- spacing discipline
- card density
- hierarchy
- quick-action behavior
- row systems
- page structure
- premium finish

## Pages Already Closest To Volt Quality

These are the strongest current Build surfaces:

| Page | Why it is closest | Why it still falls short |
| --- | --- | --- |
| Project Detail | Broad tab coverage, many project sub-surfaces, side rail, summary strip | Still feels like a mock dashboard of cards rather than a true structured project workspace |
| Dashboard | Broad operating coverage, section groupings, lots of construction-aware summaries | Too many same-weight cards and too few true control-center patterns |
| Projects | Has multiple views and useful project cards | Still lacks Volt's queue density, utility controls, and operational table quality |

## Pages Visibly Behind Volt Quality

| Page / surface | Main visual problem |
| --- | --- |
| Shell / navigation | Too simple and too static; lacks Volt's grouped operational shell language |
| Settings | Placeholder page, not a real system surface |
| Documents | List page only; not a finder/organizer/viewer |
| Finance | Metric blocks only; lacks structured analytics and collections workflow |
| Clients | Static cards with weak hierarchy and no deeper route |
| Schedule | Functional but visually thin and not workflow-rich |
| Vendors / Subs | Looks like an isolated add-on, not integrated product maturity |

## Layout / Style Mismatches

### 1. Shell mismatch

Build:

- permanent dark sidebar
- basic topbar
- single search box

Volt:

- denser shell
- grouped nav
- better mobile controls
- page context ribbon
- status/billing notices
- stronger workspace identity

Impact:

- Build feels like a starter admin template
- Volt feels like a product operating system

### 2. Spacing mismatch

Build uses generous padding and large surface rhythm almost everywhere:

- 18px to 28px card and container padding
- large radii
- wide whitespace between stacked sections

Volt is still polished, but it is tighter and more intentional:

- more information per viewport
- more compact controls
- better use of inline stats and row utilities

Impact:

- Build feels lighter but less operational
- Volt feels denser without becoming cluttered

### 3. Card density mismatch

Build relies heavily on one repeated card pattern.

Volt uses more variety:

- hero bands
- metric strips
- compact stat tiles
- dense utility rows
- queue tables
- side-by-side work panels
- locked-state / inline-state blocks

Impact:

- Build pages flatten into "card after card"
- Volt pages establish clearer priority and tempo

### 4. Hierarchy mismatch

Build often makes everything feel equally important:

- headers
- cards
- row groups
- quick actions

Volt is stronger at hierarchy:

- strong top hero
- obvious primary metrics
- control sections
- working sections
- secondary support sections

Impact:

- Build requires more scanning effort
- Volt guides attention more deliberately

### 5. Quick-action mismatch

Build has many quick-action buttons, but most are only navigational shortcuts.

Volt quick actions feel like actual workflow launch points:

- focused
- context-aware
- structurally tied to the page

Impact:

- Build overpromises action depth
- Volt feels more trustworthy and production-ready

### 6. List / row pattern mismatch

Build rows are mostly one generic list style.

Volt uses more tuned row systems:

- queue rows
- compact utility rows
- attention rows
- audit timeline rows
- finance detail rows
- workspace admin rows

Impact:

- Build lacks the operational crispness Volt already has

### 7. Detail-page layout mismatch

Build Project Detail is the closest page to Volt ambition, but it is still behind in layout quality:

- too many cards of equal visual weight
- tabs lead to more cards, not deeper structured workflows
- actions are broad but shallow

Volt uses stronger project layout discipline:

- clear header
- KPI framing
- section ownership
- inline editing patterns
- workflow-linked controls

### 8. Navigation / structure mismatch

Build navigation is flat:

- Dashboard
- Projects
- Schedule
- Documents
- Finance
- Clients
- Vendors / Subs
- Settings

Volt navigation is layered:

- Operations
- Workspace
- System
- Admin

Impact:

- Build does not yet feel like a mature business platform

### 9. State-pattern mismatch

Volt has polished patterns for:

- loading
- empty states
- restricted access
- feature locks
- upgrade prompts
- audit history states

Build has only minimal empty-state treatment.

### 10. Premium / professional appearance mismatch

Build is pleasant, but it does not yet read as premium software at Volt's level because:

- the shell is simpler
- the page kits are less distinct
- the density is lower
- the structure is flatter
- the control patterns are shallower

## Card Density / Spacing Issues

Top issues in order:

1. Too many large padded cards with similar treatment
2. Not enough compact inline metrics and utility rows
3. Oversized separation between sections compared with Volt's tighter rhythm
4. Large-radius surfaces everywhere reduce contrast between page layers
5. Table/list views are less dense than Volt's queue surfaces
6. Side rail in Project Detail is useful, but the main content still feels too card-heavy
7. Filters are visually fine but not compact enough to anchor page control systems
8. The topbar and page header consume more space without returning Volt-level utility

## Navigation / Structure Inconsistencies

1. No workspace grouping
2. No company-workspace route family
3. No team/access route family
4. No audit route family
5. No admin route family
6. No page-meta surface to orient the user within the app
7. Build-specific `Vendors / Subs` is surfaced at primary-nav level before shared-core parity exists

## Recommended Fixes In Priority Order

1. Rebuild the shell first using Volt's shared page and navigation language.
2. Introduce a Build page-kit layer equivalent to Volt's hero, section, stat-strip, and utility-row system.
3. Rework the Projects page into a true operational queue with denser rows and better controls.
4. Rework Project Detail so the header, KPI strip, actions, and section cards feel more like a project workspace and less like a mock board.
5. Rebuild Dashboard around attention, planning, quick capture, and active-project focus rather than a long card stack.
6. Replace the current Documents page with a local-only document hub patterned after Volt's finder and preview flow.
7. Replace the current Finance page with a Volt-style operational finance dashboard, even if its data stays mocked.
8. Add Company Workspace, Team, and Settings surfaces so the app gains shared-core platform depth and navigation balance.
9. Introduce consistent loading, empty, locked, and upgrade-state components to raise perceived maturity.
10. Move Build-specific depth like vendors/subs, permit-heavy flows, and deeper closeout polish behind the shared-core rebuild.

## Bottom Line

Build has enough UI material to prove direction, but not enough shared-core polish to match Volt yet.

The next design goal should not be "add more construction widgets." It should be:

- match Volt's shell
- match Volt's density
- match Volt's hierarchy
- match Volt's page structure
- then resume Build-specific expansion
