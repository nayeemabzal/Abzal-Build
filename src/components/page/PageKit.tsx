import React from 'react'
import { Link } from 'react-router-dom'

type PageTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

function toneClassName(tone: PageTone) {
  return `page-tone-${tone}`
}

export function PageShell({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`page-shell ${className}`.trim()}>{children}</div>
}

export function PageHero({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className="page-hero">
      <div className="page-hero-head">
        <div className="page-hero-copy">
          <p className="page-hero-eyebrow">{eyebrow}</p>
          <h1 className="page-hero-title">{title}</h1>
          <p className="page-hero-description">{description}</p>
        </div>
        {actions ? <div className="page-hero-actions">{actions}</div> : null}
      </div>
      {children ? <div className="page-hero-body">{children}</div> : null}
    </section>
  )
}

export function PageActionBar({
  children,
  compact = false,
}: {
  children: React.ReactNode
  compact?: boolean
}) {
  return (
    <div className={compact ? 'page-action-bar page-action-bar-compact' : 'page-action-bar'}>
      {children}
    </div>
  )
}

export function PageToolbar({
  children,
  className = '',
  compact = false,
}: {
  children: React.ReactNode
  className?: string
  compact?: boolean
}) {
  return (
    <div className={compact ? `page-toolbar page-toolbar-compact ${className}`.trim() : `page-toolbar ${className}`.trim()}>
      {children}
    </div>
  )
}

export function PageToolbarRow({
  children,
  className = '',
  scroll = false,
}: {
  children: React.ReactNode
  className?: string
  scroll?: boolean
}) {
  return (
    <div className={scroll ? `page-toolbar-row page-toolbar-row-scroll ${className}`.trim() : `page-toolbar-row ${className}`.trim()}>
      {children}
    </div>
  )
}

export function PageStatStrip({
  children,
  compact = false,
}: {
  children: React.ReactNode
  compact?: boolean
}) {
  return (
    <div className={compact ? 'page-stat-strip page-stat-strip-compact' : 'page-stat-strip'}>
      {children}
    </div>
  )
}

export function PageActionGrid({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`page-action-grid ${className}`.trim()}>{children}</div>
}

export function PageActionTile({
  eyebrow,
  title,
  detail,
  context,
  to,
  onClick,
  active = false,
  tone = 'neutral',
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  detail: React.ReactNode
  context?: React.ReactNode
  to?: string
  onClick?: () => void
  active?: boolean
  tone?: PageTone
}) {
  const className = `page-action-tile ${toneClassName(tone)}${
    active ? ' page-action-tile-active' : ''
  }`

  const content = (
    <>
      {eyebrow ? <p className="page-action-tile-eyebrow">{eyebrow}</p> : null}
      <div className="page-action-tile-title">{title}</div>
      <p className="page-action-tile-detail">{detail}</p>
      {context ? <p className="page-action-tile-context">{context}</p> : null}
    </>
  )

  if (to) {
    return (
      <Link className={className} to={to}>
        {content}
      </Link>
    )
  }

  if (onClick) {
    return (
      <button
        type="button"
        className={`${className} page-action-tile-button`}
        onClick={onClick}
        aria-pressed={active}
      >
        {content}
      </button>
    )
  }

  return <div className={className}>{content}</div>
}

export function PageStat({
  label,
  value,
  detail,
  tone = 'neutral',
}: {
  label: string
  value: React.ReactNode
  detail: React.ReactNode
  tone?: PageTone
}) {
  return (
    <article className={`page-stat ${toneClassName(tone)}`}>
      <p className="page-stat-label">{label}</p>
      <div className="page-stat-value">{value}</div>
      <p className="page-stat-detail">{detail}</p>
    </article>
  )
}

export function PageStatePanel({
  kind = 'empty',
  eyebrow,
  title,
  detail,
  actions,
  children,
}: {
  kind?: 'empty' | 'loading' | 'locked' | 'upgrade' | 'no-results'
  eyebrow?: string
  title: string
  detail: string
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className={`page-state-panel page-state-panel-${kind}`}>
      <div className="page-state-panel-header">
        <div className="page-state-panel-copy">
          <p className="page-state-panel-label">{eyebrow ?? kind}</p>
          <h3 className="page-state-panel-title">{title}</h3>
          <p className="page-state-panel-detail">{detail}</p>
        </div>
        {actions ? <div className="page-state-panel-actions">{actions}</div> : null}
      </div>
      {children ? <div className="page-state-panel-body">{children}</div> : null}
    </section>
  )
}

export function PageStateGrid({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`page-state-grid ${className}`.trim()}>{children}</div>
}

export function PageWorkspaceStage({
  eyebrow = 'Action Workspace',
  title,
  description,
  actions,
  active,
  emptyTitle,
  emptyDetail,
  emptyEyebrow = 'Display Mode',
  emptyActions,
  children,
  className = '',
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: React.ReactNode
  active: boolean
  emptyTitle: string
  emptyDetail: string
  emptyEyebrow?: string
  emptyActions?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <PageSection
      eyebrow={eyebrow}
      title={title}
      description={description}
      actions={actions}
      className={`page-workspace-stage${
        active ? ' page-workspace-stage-active' : ' page-workspace-stage-idle'
      } ${className}`.trim()}
    >
      {active ? (
        <div className="page-workspace-stage-body">
          <div aria-hidden="true" className="page-workspace-stage-handle" />
          {children}
        </div>
      ) : (
        <div className="page-workspace-stage-empty">
          <PageStatePanel
            kind="empty"
            eyebrow={emptyEyebrow}
            title={emptyTitle}
            detail={emptyDetail}
            actions={emptyActions}
          />
        </div>
      )}
    </PageSection>
  )
}

export function PageSection({
  eyebrow,
  title,
  description,
  actions,
  children,
  className = '',
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`page-section ${className}`.trim()}>
      <div className="page-section-header">
        <div className="page-section-copy">
          {eyebrow ? <p className="page-section-eyebrow">{eyebrow}</p> : null}
          <h2 className="page-section-title">{title}</h2>
          {description ? <p className="page-section-description">{description}</p> : null}
        </div>
        {actions ? <div className="page-section-actions">{actions}</div> : null}
      </div>
      <div className="page-section-body">{children}</div>
    </section>
  )
}

export function PageSplitLayout({
  main,
  side,
  className = '',
  mainClassName = '',
  sideClassName = '',
}: {
  main: React.ReactNode
  side?: React.ReactNode
  className?: string
  mainClassName?: string
  sideClassName?: string
}) {
  return (
    <div className={`page-split-layout ${className}`.trim()}>
      <div className={`page-split-main ${mainClassName}`.trim()}>{main}</div>
      {side ? <aside className={`page-split-side ${sideClassName}`.trim()}>{side}</aside> : null}
    </div>
  )
}

export function PageInlineState({
  title,
  detail,
  tone = 'neutral',
}: {
  title: string
  detail: string
  tone?: PageTone
}) {
  return (
    <div className={`page-inline-state ${toneClassName(tone)}`}>
      <strong>{title}</strong>
      <p>{detail}</p>
    </div>
  )
}

export function PageTag({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode
  tone?: PageTone
}) {
  return <span className={`page-tag ${toneClassName(tone)}`}>{children}</span>
}

export function PageDataRow({
  eyebrow,
  title,
  detail,
  meta,
  side,
  actions,
  to,
  onClick,
  active = false,
  className = '',
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  detail?: React.ReactNode
  meta?: React.ReactNode
  side?: React.ReactNode
  actions?: React.ReactNode
  to?: string
  onClick?: () => void
  active?: boolean
  className?: string
}) {
  const content = (
    <>
      <div className="page-data-row-main">
        {eyebrow ? <p className="page-data-row-eyebrow">{eyebrow}</p> : null}
        <div className="page-data-row-title">{title}</div>
        {detail ? <div className="page-data-row-detail">{detail}</div> : null}
        {meta ? <div className="page-data-row-meta">{meta}</div> : null}
      </div>
      {side ? <div className="page-data-row-side">{side}</div> : null}
    </>
  )

  const row = to ? (
    <Link
      className={`page-data-row page-data-row-link${
        active ? ' page-data-row-emphasis' : ''
      } ${className}`.trim()}
      to={to}
    >
      {content}
    </Link>
  ) : onClick ? (
    <button
      type="button"
      className={`page-data-row page-data-row-link page-data-row-button${
        active ? ' page-data-row-emphasis' : ''
      } ${className}`.trim()}
      onClick={onClick}
      aria-pressed={active}
    >
      {content}
    </button>
  ) : (
    <div className={`page-data-row${active ? ' page-data-row-emphasis' : ''} ${className}`.trim()}>
      {content}
    </div>
  )

  if (!actions) {
    return row
  }

  return (
    <div className="page-data-row-shell">
      {row}
      <div className="page-data-row-actions">{actions}</div>
    </div>
  )
}
