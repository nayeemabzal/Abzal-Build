import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { CloseoutWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

function getChecklistTone(status: 'ready' | 'watch' | 'blocked') {
  if (status === 'ready') return 'success' as const
  if (status === 'blocked') return 'danger' as const
  return 'warning' as const
}

export default function CloseoutDetailPanel({
  entry,
}: {
  entry: CloseoutWorkspaceItem | null
}) {
  return (
    <Card
      title={entry ? `${entry.closeout.projectName} closeout` : 'Closeout Detail'}
      subtitle={
        entry
          ? `${entry.closeout.clientName} · ${entry.currentPhase} · ${entry.percentComplete}% complete`
          : 'Select a closeout package to inspect turnover checklist posture, warranty coverage, packet readiness, and linked project context.'
      }
    >
      {entry ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(entry.closeout.projectId, 'Closeout')}>
              Open Project
            </Link>
            <Link className="button button-secondary" to="/documents">
              Review Docs
            </Link>
            <Link className="button button-secondary" to="/finance">
              Review Finance
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={entry.attentionTone}>{entry.projectStatus}</PageTag>
            {entry.packetReady ? <PageTag tone="success">packet ready</PageTag> : <PageTag tone="warning">packet watch</PageTag>}
            {entry.signoffPending ? <PageTag tone="danger">signoff pending</PageTag> : null}
            {entry.inspectionPending ? <PageTag tone="warning">inspection watch</PageTag> : null}
            {entry.punchOpen ? <PageTag tone="warning">punch open</PageTag> : null}
            {entry.ownerShareReady ? <PageTag tone="success">owner-share ready</PageTag> : null}
          </div>

          <div className="closeout-metric-grid">
            <div>
              <span className="helper-text">Project status</span>
              <strong>{entry.projectStatus}</strong>
            </div>
            <div>
              <span className="helper-text">Completion</span>
              <strong>{entry.percentComplete}%</strong>
            </div>
            <div>
              <span className="helper-text">Warranty items</span>
              <strong>{entry.activeWarrantyItems}</strong>
            </div>
            <div>
              <span className="helper-text">Open issues</span>
              <strong>{entry.openWarrantyIssues}</strong>
            </div>
          </div>

          <PageInlineState
            tone={entry.attentionTone}
            title="Closeout posture"
            detail={`${entry.closeout.snapshot.finalInvoice} · ${entry.closeout.snapshot.signedCompletion} · ${entry.closeout.snapshot.inspectionApprovals}`}
          />

          <div className="stack">
            <strong>Turnover checklist</strong>
            {entry.checklist.map((check) => (
              <PageDataRow
                key={check.id}
                title={
                  <div className="row-title">
                    <strong>{check.label}</strong>
                    <Badge tone={getChecklistTone(check.status)}>{check.status}</Badge>
                  </div>
                }
                detail={check.detail}
              />
            ))}
          </div>

          <div className="stack">
            <strong>Linked closeout docs</strong>
            {entry.linkedDocuments.length ? (
              entry.linkedDocuments.map((document) => (
                <PageDataRow
                  key={document.id}
                  eyebrow={document.bucketKey}
                  title={
                    <div className="row-title">
                      <strong>{document.name}</strong>
                      <Badge tone={document.readiness === 'ready' ? 'success' : 'warning'}>
                        {document.readiness}
                      </Badge>
                    </div>
                  }
                  detail={`${document.category} · ${document.sourceLabel}`}
                  meta={
                    <>
                      <span>{formatCompactDate(document.uploadedOn)}</span>
                      <span>{document.visibilityDraft}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="warning"
                title="No closeout packet docs are linked yet"
                detail="Packet ready, metadata needed."
              />
            )}
          </div>

          <div className="stack">
            <strong>Final billing and approvals</strong>
            {entry.linkedInvoices.length ? (
              entry.linkedInvoices.map((invoice) => (
                <PageDataRow
                  key={invoice.id}
                  eyebrow={invoice.invoiceNumber}
                  title={
                    <div className="row-title">
                      <strong>{invoice.title}</strong>
                      <Badge tone={invoice.status === 'paid' ? 'success' : invoice.status === 'draft' ? 'warning' : 'info'}>
                        {invoice.status}
                      </Badge>
                    </div>
                  }
                  detail={invoice.note}
                  meta={
                    <>
                      <span>{formatCompactDate(invoice.dueDate)}</span>
                      <span>{invoice.source}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone={entry.finalInvoiceReady ? 'neutral' : 'warning'}
                title={entry.finalInvoiceReady ? 'No closeout invoice rows were linked' : 'Final billing still needs stronger visibility'}
                detail="Invoices appear here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Warranty watch</strong>
            {entry.warrantyIssueViews.length ? (
              entry.warrantyIssueViews.map((issue) => (
                <PageDataRow
                  key={issue.issue.id}
                  eyebrow={issue.issue.source}
                  title={
                    <div className="row-title">
                      <strong>{issue.issue.itemCovered}</strong>
                      <Badge tone={issue.attentionTone}>{issue.issue.status}</Badge>
                    </div>
                  }
                  detail={issue.issue.note}
                  meta={
                    <>
                      <span>{issue.issue.owner}</span>
                      <span>{issue.issue.targetResolutionDate ?? 'No target set'}</span>
                    </>
                  }
                />
              ))
            ) : entry.activeWarrantyItems ? (
              entry.closeout.snapshot.warrantyItems.map((item) => (
                <PageDataRow
                  key={item.id}
                  eyebrow={item.vendor}
                  title={<strong>{item.itemCovered}</strong>}
                  detail={item.notes}
                  meta={
                    <>
                      <span>{formatCompactDate(item.issueDate)}</span>
                      <span>{formatCompactDate(item.expirationDate)}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No warranty coverage is staged yet"
                detail="Warranty surfaces here."
              />
            )}
          </div>

          <div className="closeout-detail-stack">
            <div className="closeout-side-note">
              <strong>Inspection posture</strong>
              <p>
                {entry.inspectionPending
                  ? 'Inspection approvals are still holding turnover readiness for this project.'
                  : 'Inspection posture currently reads as ready enough for turnover review.'}
              </p>
            </div>
            <div className="closeout-side-note">
              <strong>Punch linkage</strong>
              <p>
                {entry.punchOpen
                  ? `${entry.linkedPunchItems.filter((item) => item.status !== 'Closed').length} visible punch item${entry.linkedPunchItems.filter((item) => item.status !== 'Closed').length === 1 ? '' : 's'} still need to clear before turnover can fully settle.`
                  : 'No open punch pressure is currently attached to this closeout package.'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No closeout package selected"
          detail="Pick package for details."
        />
      )}
    </Card>
  )
}
