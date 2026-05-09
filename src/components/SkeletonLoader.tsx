/**
 * SkeletonLoader — animated placeholder shapes that match page layouts
 * while data is loading. Uses the existing shimmer keyframe from styles.css.
 *
 * Usage:
 *   <SkeletonWorkspace />           — full workspace shell skeleton
 *   <SkeletonDashboard />           — dashboard-specific skeleton
 *   <SkeletonProjectDetail />       — project detail skeleton
 *   <SkeletonLine width="60%" />    — single line placeholder
 *   <SkeletonBlock height={120} />  — rectangular block placeholder
 */

/* ------------------------------------------------------------------ */
/*  Primitive skeleton shapes                                          */
/* ------------------------------------------------------------------ */

export function SkeletonLine({
  width = '100%',
  height = 14,
  className = '',
}: {
  width?: string | number
  height?: number
  className?: string
}) {
  return (
    <div
      className={`skeleton-line ${className}`}
      style={{ width, height }}
      aria-hidden
    />
  )
}

export function SkeletonBlock({
  width = '100%',
  height = 80,
  radius = 8,
  className = '',
}: {
  width?: string | number
  height?: number
  radius?: number
  className?: string
}) {
  return (
    <div
      className={`skeleton-block ${className}`}
      style={{ width, height, borderRadius: radius }}
      aria-hidden
    />
  )
}

export function SkeletonCircle({
  size = 36,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <div
      className={`skeleton-block ${className}`}
      style={{ width: size, height: size, borderRadius: '50%' }}
      aria-hidden
    />
  )
}

/* ------------------------------------------------------------------ */
/*  Composite skeleton groups                                          */
/* ------------------------------------------------------------------ */

function SkeletonStatStrip() {
  return (
    <div className="skeleton-stat-strip">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="skeleton-stat-card">
          <SkeletonLine width="50%" height={10} />
          <SkeletonLine width="40%" height={20} />
        </div>
      ))}
    </div>
  )
}

function SkeletonFeedRow() {
  return (
    <div className="skeleton-feed-row">
      <SkeletonCircle size={32} />
      <div className="skeleton-feed-row-copy">
        <SkeletonLine width="55%" height={13} />
        <SkeletonLine width="80%" height={11} />
      </div>
      <SkeletonLine width={60} height={11} />
    </div>
  )
}

function SkeletonFeedList({ rows = 5 }: { rows?: number }) {
  return (
    <div className="skeleton-feed-list">
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonFeedRow key={i} />
      ))}
    </div>
  )
}

function SkeletonRailSection() {
  return (
    <div className="skeleton-rail-section">
      <SkeletonLine width="40%" height={11} />
      <SkeletonLine width="90%" height={12} />
      <SkeletonLine width="70%" height={12} />
      <SkeletonLine width="55%" height={12} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Workspace shell skeleton (matches most pages)                      */
/* ------------------------------------------------------------------ */

export function SkeletonWorkspace({ label = 'Loading workspace' }: { label?: string }) {
  return (
    <div className="skeleton-workspace" role="status" aria-label={label}>
      {/* Command header */}
      <div className="skeleton-command-header">
        <SkeletonLine width="30%" height={18} />
        <div className="skeleton-command-actions">
          <SkeletonBlock width={80} height={28} radius={6} />
          <SkeletonBlock width={80} height={28} radius={6} />
        </div>
      </div>

      {/* Status strip */}
      <SkeletonStatStrip />

      {/* Body: rail + active pane + context rail */}
      <div className="skeleton-workspace-body">
        {/* Mode rail */}
        <div className="skeleton-mode-rail">
          <SkeletonLine width="60%" height={11} />
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonBlock key={i} width="100%" height={28} radius={6} />
          ))}
        </div>

        {/* Active pane */}
        <div className="skeleton-active-pane">
          <SkeletonFeedList rows={6} />
        </div>

        {/* Context rail */}
        <div className="skeleton-context-rail">
          <SkeletonRailSection />
          <SkeletonRailSection />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Dashboard skeleton                                                 */
/* ------------------------------------------------------------------ */

export function SkeletonDashboard({ label = 'Loading dashboard' }: { label?: string } = {}) {
  return (
    <div className="skeleton-workspace" role="status" aria-label={label}>
      {/* Attention center */}
      <div className="skeleton-attention">
        <SkeletonLine width="45%" height={18} />
        <SkeletonLine width="65%" height={13} />
        <SkeletonStatStrip />
      </div>

      {/* Quick capture */}
      <SkeletonBlock width="100%" height={44} radius={8} />

      {/* Body */}
      <div className="skeleton-workspace-body">
        <div className="skeleton-mode-rail">
          <SkeletonLine width="50%" height={11} />
          {[1, 2, 3, 4].map((i) => (
            <SkeletonBlock key={i} width="100%" height={28} radius={6} />
          ))}
        </div>
        <div className="skeleton-active-pane">
          <SkeletonFeedList rows={5} />
        </div>
        <div className="skeleton-context-rail">
          <SkeletonRailSection />
          <SkeletonRailSection />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Project Detail skeleton                                            */
/* ------------------------------------------------------------------ */

export function SkeletonProjectDetail({ label = 'Loading project' }: { label?: string } = {}) {
  return (
    <div className="skeleton-workspace" role="status" aria-label={label}>
      {/* Project header */}
      <div className="skeleton-project-header">
        <div className="skeleton-project-header-left">
          <SkeletonLine width="35%" height={12} />
          <SkeletonLine width="55%" height={20} />
          <SkeletonLine width="40%" height={12} />
        </div>
        <div className="skeleton-command-actions">
          <SkeletonBlock width={90} height={30} radius={6} />
          <SkeletonBlock width={90} height={30} radius={6} />
        </div>
      </div>

      {/* Workspace tabs */}
      <div className="skeleton-tabs">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <SkeletonBlock key={i} width={70} height={28} radius={6} />
        ))}
      </div>

      {/* Body */}
      <div className="skeleton-workspace-body">
        <div className="skeleton-active-pane" style={{ flex: 1 }}>
          <SkeletonStatStrip />
          <SkeletonFeedList rows={4} />
        </div>
        <div className="skeleton-context-rail">
          <SkeletonRailSection />
          <SkeletonRailSection />
          <SkeletonRailSection />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Finance skeleton                                                   */
/* ------------------------------------------------------------------ */

export function SkeletonFinance({ label = 'Loading finance' }: { label?: string } = {}) {
  return (
    <div className="skeleton-workspace" role="status" aria-label={label}>
      <div className="skeleton-command-header">
        <SkeletonLine width="25%" height={18} />
        <div className="skeleton-command-actions">
          <SkeletonBlock width={100} height={28} radius={6} />
        </div>
      </div>
      <SkeletonStatStrip />
      <div className="skeleton-workspace-body">
        <div className="skeleton-mode-rail">
          <SkeletonLine width="50%" height={11} />
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonBlock key={i} width="100%" height={28} radius={6} />
          ))}
        </div>
        <div className="skeleton-active-pane">
          <SkeletonBlock width="100%" height={100} radius={8} />
          <SkeletonFeedList rows={5} />
        </div>
        <div className="skeleton-context-rail">
          <SkeletonRailSection />
          <SkeletonRailSection />
        </div>
      </div>
    </div>
  )
}
