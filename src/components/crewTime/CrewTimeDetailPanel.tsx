import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { CrewTimeWorkspaceItem } from '../../lib/services/contracts'
import { formatCurrency, formatLongDate } from '../../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../../utils/projectDetailRouting'

export default function CrewTimeDetailPanel({
  item,
}: {
  item: CrewTimeWorkspaceItem | null
}) {
  return (
    <Card
      title={item ? `${item.entry.employeeName} labor detail` : 'Crew Time Detail'}
      subtitle={
        item
          ? `${item.entry.projectName} · ${formatLongDate(item.entry.workDate)} · ${item.entry.phase}`
          : 'Select a crew-time row to inspect cost posture, linked project context, and next workflow paths.'
      }
    >
      {item ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(item.entry.projectId, 'Tasks')}>
              Open Project
            </Link>
            <Link className="button button-secondary" to={getProjectScopedModulePath('/finance', item.entry.projectId)}>
              Review Finance
            </Link>
            <Link className="button button-secondary" to="/team">
              Review Team
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={item.attentionTone}>{item.attentionNote}</PageTag>
            <PageTag tone={item.entry.laborType === 'field' ? 'info' : 'neutral'}>
              {item.entry.laborType}
            </PageTag>
            <PageTag tone={item.uncosted ? 'danger' : 'success'}>
              {item.entry.costStatus}
            </PageTag>
            <PageTag tone={item.budgetWatch ? 'warning' : 'success'}>
              {item.entry.budgetStatus}
            </PageTag>
          </div>

          <div className="module-metric-grid">
            <div>
              <span className="helper-text">Hours</span>
              <strong>{item.entry.hours}</strong>
            </div>
            <div>
              <span className="helper-text">Overtime</span>
              <strong>{item.entry.overtimeHours}</strong>
            </div>
            <div>
              <span className="helper-text">Rate</span>
              <strong>
                {item.entry.hourlyCostRate > 0
                  ? formatCurrency(item.entry.hourlyCostRate)
                  : 'Pending'}
              </strong>
            </div>
            <div>
              <span className="helper-text">Labor cost</span>
              <strong>{formatCurrency(item.entry.laborCost)}</strong>
            </div>
          </div>

          <PageInlineState
            tone={item.attentionTone}
            title={`${item.entry.employeeName} · ${item.entry.laborClass}`}
            detail={item.entry.note}
          />

          <div className="module-detail-stack">
            <div className="module-side-note">
              <strong>Entry source</strong>
              <p>{item.entry.entrySource}</p>
            </div>
            <div className="module-side-note">
              <strong>Project/client</strong>
              <p>
                {item.entry.projectName} · {item.entry.clientName}
              </p>
            </div>
            <div className="module-side-note">
              <strong>Linked employee</strong>
              <p>
                {item.linkedEmployee
                  ? `${item.linkedEmployee.displayName} · ${item.linkedEmployee.role}`
                  : 'No linked employee record resolved'}
              </p>
            </div>
          </div>

          <div className="stack">
            <strong>Linked records</strong>
            {item.linkedRecords.length ? (
              item.linkedRecords.map((record) => (
                <PageDataRow
                  key={`${record.linkedRecordType}-${record.id}`}
                  to={record.route}
                  eyebrow={record.linkedRecordType}
                  title={<strong>{record.label}</strong>}
                  detail={record.detail}
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No linked records resolved"
                detail="Context appears here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Workflow paths</strong>
            {item.workflowPaths.map((path) => (
              <PageDataRow
                key={path.id}
                to={path.route}
                eyebrow={path.status}
                title={
                  <div className="row-title">
                    <strong>{path.label}</strong>
                    <PageTag tone={path.status === 'blocked' ? 'danger' : path.status === 'watch' ? 'warning' : 'success'}>
                      {path.status}
                    </PageTag>
                  </div>
                }
                detail={path.detail}
              />
            ))}
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No crew-time row selected"
          detail="Pick labor entry for details."
        />
      )}
    </Card>
  )
}
