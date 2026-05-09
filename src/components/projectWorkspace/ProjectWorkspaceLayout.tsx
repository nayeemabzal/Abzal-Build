import React from 'react'

export interface ProjectStatusItem {
  id: string
  label: string
  value: string
  detail?: string
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface ProjectModuleItem {
  id: string
  label: string
  count?: number | null
}

export function ProjectWorkspaceShell({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="project-workspace-shell">{children}</div>
}

export function ProjectCommandHeader({
  title,
  subtitle,
  meta,
  actions,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  meta?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <header className="project-command-header">
      <div className="project-command-header-main">
        <div className="project-command-header-copy">
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {meta ? <div className="project-command-header-meta">{meta}</div> : null}
      </div>
      {actions ? <div className="project-command-header-actions">{actions}</div> : null}
    </header>
  )
}

export function ProjectStatusStrip({
  items,
}: {
  items: ProjectStatusItem[]
}) {
  return (
    <div className="project-status-strip" role="list" aria-label="Project status strip">
      {items.map((item) => (
        <div
          key={item.id}
          className="project-status-pill"
          data-tone={item.tone ?? 'neutral'}
          role="listitem"
        >
          <span className="project-status-pill-label">{item.label}</span>
          <strong className="project-status-pill-value">{item.value}</strong>
          {item.detail ? <span className="project-status-pill-detail">{item.detail}</span> : null}
        </div>
      ))}
    </div>
  )
}

export function ProjectModuleRail({
  modules,
  activeModule,
  onSelect,
}: {
  modules: ProjectModuleItem[]
  activeModule: string
  onSelect: (moduleId: string) => void
}) {
  return (
    <nav className="project-module-rail" aria-label="Project modules">
      {modules.map((module) => (
        <button
          key={module.id}
          className={`project-module-rail-item${module.id === activeModule ? ' active' : ''}`}
          onClick={() => onSelect(module.id)}
          type="button"
        >
          <span className="project-module-rail-label">{module.label}</span>
          {module.count != null ? (
            <span className="project-module-rail-count">{module.count}</span>
          ) : null}
        </button>
      ))}
    </nav>
  )
}

export function ProjectActivePane({
  eyebrow,
  title,
  subtitle,
  nav,
  actions,
  children,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  nav?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="project-active-pane">
      <div className="project-active-pane-header">
        <div className="project-active-pane-copy">
          {eyebrow ? <span className="project-active-pane-eyebrow">{eyebrow}</span> : null}
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions ? <div className="project-active-pane-actions">{actions}</div> : null}
      </div>
      {nav ? <div className="project-active-pane-nav">{nav}</div> : null}
      <div className="project-active-pane-body">{children}</div>
    </section>
  )
}

export function ProjectContextRail({
  children,
}: {
  children: React.ReactNode
}) {
  return <aside className="project-context-rail">{children}</aside>
}

export function ProjectPanelSection({
  id,
  title,
  subtitle,
  actions,
  children,
}: {
  id?: string
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="project-panel-section" id={id}>
      <div className="project-panel-section-header">
        <div className="project-panel-section-copy">
          <h3>{title}</h3>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions ? <div className="project-panel-section-actions">{actions}</div> : null}
      </div>
      <div className="project-panel-section-body">{children}</div>
    </section>
  )
}
