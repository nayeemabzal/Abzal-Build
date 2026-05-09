import React from 'react'
import { Link } from 'react-router-dom'

export interface ProjectsStatusItem {
  id: string
  label: string
  value: string
  detail?: string
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export function ProjectsWorkspaceShell({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="projects-workspace-shell">{children}</div>
}

export function ProjectsCommandHeader({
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
    <header className="projects-command-header">
      <div className="projects-command-header-main">
        <div className="projects-command-header-copy">
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {meta ? <div className="projects-command-header-meta">{meta}</div> : null}
      </div>
      {actions ? <div className="projects-command-header-actions">{actions}</div> : null}
    </header>
  )
}

export function ProjectsStatusStrip({
  items,
}: {
  items: ProjectsStatusItem[]
}) {
  return (
    <div className="projects-status-strip" role="list" aria-label="Projects status strip">
      {items.map((item) => (
        <div
          key={item.id}
          className="projects-status-pill"
          data-tone={item.tone ?? 'neutral'}
          role="listitem"
        >
          <span className="projects-status-pill-label">{item.label}</span>
          <strong className="projects-status-pill-value">{item.value}</strong>
          {item.detail ? (
            <span className="projects-status-pill-detail">{item.detail}</span>
          ) : null}
        </div>
      ))}
    </div>
  )
}

export function ProjectsModeRail({
  children,
}: {
  children: React.ReactNode
}) {
  return <aside className="projects-mode-rail">{children}</aside>
}

export function ProjectsActivePane({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="projects-active-pane">
      <div className="projects-active-pane-header">
        <div className="projects-active-pane-copy">
          {eyebrow ? <span className="projects-active-pane-eyebrow">{eyebrow}</span> : null}
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions ? <div className="projects-active-pane-actions">{actions}</div> : null}
      </div>
      <div className="projects-active-pane-body">{children}</div>
    </section>
  )
}

export function ProjectsContextRail({
  children,
}: {
  children: React.ReactNode
}) {
  return <aside className="projects-context-rail">{children}</aside>
}

export function ProjectsPanelSection({
  title,
  subtitle,
  actions,
  children,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="projects-panel-section">
      <div className="projects-panel-section-header">
        <div className="projects-panel-section-copy">
          <h3>{title}</h3>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions ? <div className="projects-panel-section-actions">{actions}</div> : null}
      </div>
      <div className="projects-panel-section-body">{children}</div>
    </section>
  )
}

export function ProjectsWorkspaceFeed({
  children,
  compact = false,
}: {
  children: React.ReactNode
  compact?: boolean
}) {
  return (
    <div className={`projects-workspace-feed${compact ? ' compact' : ''}`}>{children}</div>
  )
}

export function ProjectsWorkspaceFeedRow({
  eyebrow,
  title,
  detail,
  meta,
  side,
  to,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  detail?: React.ReactNode
  meta?: React.ReactNode
  side?: React.ReactNode
  to?: string
}) {
  const content = (
    <>
      <div className="projects-workspace-feed-row-main">
        <div className="projects-workspace-feed-row-copy">
          {eyebrow ? (
            <span className="projects-workspace-feed-row-eyebrow">{eyebrow}</span>
          ) : null}
          <strong className="projects-workspace-feed-row-title">{title}</strong>
          {detail ? (
            <p className="projects-workspace-feed-row-detail">{detail}</p>
          ) : null}
        </div>
        {meta ? <div className="projects-workspace-feed-row-meta">{meta}</div> : null}
      </div>
      {side ? <div className="projects-workspace-feed-row-side">{side}</div> : null}
    </>
  )

  if (to) {
    return (
      <Link className="projects-workspace-feed-row projects-workspace-feed-row-link" to={to}>
        {content}
      </Link>
    )
  }

  return <div className="projects-workspace-feed-row">{content}</div>
}
