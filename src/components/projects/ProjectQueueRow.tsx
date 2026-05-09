import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import ProgressBar from '../ProgressBar'
import { PageTag } from '../page/PageKit'
import type { BuildProjectAggregate } from '../../lib/data/backendTypes'
import { formatCompactDate, formatCurrency } from '../../utils/format'
import {
  getProjectDisplayType,
  getProjectPrimaryMetric,
} from '../../utils/projectFinancialMode'

interface ProjectQueueRowMetric {
  label: string
  value: React.ReactNode
}

interface ProjectQueueRowSignal {
  label: React.ReactNode
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

function getProjectHealthTone(project: BuildProjectAggregate) {
  if (project.health === 'At Risk') return 'danger' as const
  if (project.health === 'Watch') return 'warning' as const
  return 'success' as const
}

function getPermitTone(project: BuildProjectAggregate) {
  if (project.permitStatus === 'Inspection pending') return 'warning' as const
  if (project.permitStatus === 'Final signed off') return 'success' as const
  return 'neutral' as const
}

export default function ProjectQueueRow({
  project,
  metrics,
  to,
  active = false,
  className = '',
  eyebrow,
  sideFooter,
  context,
  signals,
  actions,
}: {
  project: BuildProjectAggregate
  metrics: ProjectQueueRowMetric[]
  to: string
  active?: boolean
  className?: string
  eyebrow?: React.ReactNode
  sideFooter?: React.ReactNode
  context?: React.ReactNode
  signals?: ProjectQueueRowSignal[]
  actions?: React.ReactNode
}) {
  return (
    <div
      className={`project-queue-row-shell${active ? ' active' : ''} ${className}`.trim()}
      data-active={active ? 'true' : 'false'}
    >
      <Link className="project-queue-row-link" to={to}>
        <div className="project-queue-row-shell-copy">
          <span className="project-queue-row-eyebrow">{eyebrow ?? project.clientName}</span>
          <div className="project-queue-row-title">
            <div className="row-title">
              <strong>{project.name}</strong>
              <Badge tone={getProjectHealthTone(project)}>{project.health}</Badge>
              <Badge tone={project.status === 'Closeout' ? 'warning' : 'neutral'}>
                {project.status}
              </Badge>
              <PageTag tone="neutral">{project.projectType}</PageTag>
              <PageTag tone="neutral">{project.financialMode}</PageTag>
            </div>
            <span className="project-queue-row-address">{project.address}</span>
          </div>
        </div>

        <div className="project-queue-row-content">
          <div className="project-queue-row-detail-stack">
            <div className="project-queue-row-grid">
              {metrics.map((metric) => (
                <div key={metric.label}>
                  <span className="project-micro-label">{metric.label}</span>
                  <strong>{metric.value}</strong>
                </div>
              ))}
            </div>
            {context ? <p className="project-queue-row-context">{context}</p> : null}
            {signals?.length ? (
              <div className="project-queue-row-signals">
                {signals.map((signal, index) => (
                  <PageTag key={`${project.id}-signal-${index}`} tone={signal.tone}>
                    {signal.label}
                  </PageTag>
                ))}
              </div>
            ) : null}
          </div>

          <div className="project-queue-row-progress">
            <ProgressBar value={project.percentComplete} label="Complete" />
            <ProgressBar value={project.budgetUsedPercent} label="Budget used" />
          </div>

          <div className="project-queue-row-side">
            <span>{formatCompactDate(project.nextMilestoneDate)}</span>
            <strong>{formatCurrency(getProjectPrimaryMetric(project).value)}</strong>
            <span>{getProjectPrimaryMetric(project).label}</span>
            {sideFooter ?? <PageTag tone={getPermitTone(project)}>{project.permitStatus}</PageTag>}
          </div>
        </div>
      </Link>
      {actions ? <div className="project-queue-row-actions">{actions}</div> : null}
    </div>
  )
}
