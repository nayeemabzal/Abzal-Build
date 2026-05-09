import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import EstimateBillingHandoff from '../finance/EstimateBillingHandoff'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { PreconstructionWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'
import {
  getPreconstructionDetailPath,
  getProjectDetailPath,
} from '../../utils/projectDetailRouting'
import {
  getPreconstructionPrimaryMetric,
  getPreconstructionSecondaryMetric,
} from '../../utils/projectFinancialMode'
import { getTristateTone } from '../../utils/toneMappers'


function getStageTone(item: PreconstructionWorkspaceItem) {
  if (item.readyToConvert) return 'success' as const
  if (item.approvalsWaiting) return 'warning' as const
  if (item.converted) return 'info' as const
  return 'neutral' as const
}

export default function PreconstructionDetailPanel({
  item,
}: {
  item: PreconstructionWorkspaceItem | null
}) {
  if (!item) {
    return (
      <Card
        title="Selected Opportunity"
        subtitle="Packet and scope review."
      >
        <PageInlineState
          tone="neutral"
          title="No opportunity is selected yet"
          detail="Intake to project review."
        />
      </Card>
    )
  }

  return (
    <div className="page-rail-stack">
      <Card
        title="Selected Opportunity"
        subtitle="Conversion and packet posture."
      >
        <div className="stack">
          <div className="row-title">
            <strong>{item.record.title}</strong>
            <Badge tone={getStageTone(item)}>{item.record.stage}</Badge>
            <PageTag tone="neutral">{item.record.projectType}</PageTag>
            <PageTag tone="neutral">{item.record.financialMode}</PageTag>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span>Client</span>
              <strong>{item.record.clientName}</strong>
            </div>
            <div className="detail-item">
              <span>{getPreconstructionPrimaryMetric(item.record).label}</span>
              <strong>{formatCurrency(getPreconstructionPrimaryMetric(item.record).value)}</strong>
            </div>
            <div className="detail-item">
              <span>{getPreconstructionSecondaryMetric(item.record).label}</span>
              <strong>{formatCurrency(getPreconstructionSecondaryMetric(item.record).value)}</strong>
            </div>
            <div className="detail-item">
              <span>Target start</span>
              <strong>
                {item.record.targetStartDate
                  ? formatCompactDate(item.record.targetStartDate)
                  : 'TBD'}
              </strong>
            </div>
          </div>

          <PageInlineState
            tone={item.focusTone}
            title={
              item.readyToConvert
                ? 'This opportunity is ready for project conversion'
                : item.converted
                  ? 'This opportunity already converted into a live job'
                  : item.approvalsWaiting
                    ? 'This opportunity is waiting on approval or deposit posture'
                    : 'This opportunity still needs scope and packet shaping'
            }
            detail={item.attentionNote}
          />

          <PageActionBar compact>
            {item.linkedProject ? (
              <Link className="button" to={getProjectDetailPath(item.linkedProject.id)}>
                Open Live Project
              </Link>
            ) : (
              <Link className="button" to="/projects">
                Project Queue
              </Link>
            )}
            {item.linkedClient ? (
              <Link className="button button-secondary" to={`/clients/${item.linkedClient.id}`}>
                Client Context
              </Link>
            ) : (
              <Link className="button button-secondary" to="/clients">
                Client Directory
              </Link>
            )}
            <Link
              className="button button-secondary"
              to={getPreconstructionDetailPath(
                item.record.id,
                item.linkedClient?.id ?? item.record.clientId ?? undefined,
              )}
            >
              Open Estimate / Proposal
            </Link>
          </PageActionBar>
        </div>
      </Card>

      <EstimateBillingHandoff
        projectId={item.linkedProject?.id}
        projectName={item.linkedProject?.name ?? item.record.title}
        financialMode={item.linkedProject?.financialMode ?? item.record.financialMode}
      />

      <Card
        title="Packet Readiness"
        subtitle="Pre-conversion posture."
      >
        <div className="stack">
          {item.packetChecklist.map((entry) => (
            <PageDataRow
              key={entry.id}
              title={
                <div className="row-title">
                  <strong>{entry.label}</strong>
                  <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                </div>
              }
              detail={entry.detail}
            />
          ))}
        </div>
      </Card>

      <Card
        title="Conversion Plan"
        subtitle="Estimate and kickoff to project."
      >
        <div className="stack">
          {item.conversionChecklist.map((entry) => (
            <PageDataRow
              key={entry.id}
              to={entry.route}
              title={
                <div className="row-title">
                  <strong>{entry.label}</strong>
                  <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                </div>
              }
              detail={entry.detail}
            />
          ))}
        </div>
      </Card>

      <Card
        title="Workflow Paths"
        subtitle="Anchored to projects."
      >
        <div className="stack">
          {item.workflowPaths.map((entry) => (
            <PageDataRow
              key={entry.id}
              to={entry.route}
              title={
                <div className="row-title">
                  <strong>{entry.label}</strong>
                  <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                </div>
              }
              detail={entry.detail}
            />
          ))}
        </div>
      </Card>
    </div>
  )
}
