import React, { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  PageShell,
  PageStatePanel,
  PageActionBar,
  PageTag,
  PageDataRow,
} from '../components/page/PageKit'
import {
  ProjectsWorkspaceShell,
  ProjectsCommandHeader,
  ProjectsStatusStrip,
  ProjectsActivePane,
  ProjectsContextRail,
  ProjectsPanelSection,
  type ProjectsStatusItem,
} from '../components/projects/ProjectsWorkspaceLayout'
import type { BuildInvoiceRecord, BuildPaymentRecord } from '../lib/data/backendTypes'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { getProjectDetailPath } from '../utils/projectDetailRouting'
import { getInvoiceStatusTone } from '../utils/toneMappers'
import { isVoidedInvoice, getActiveOpenBalance, getActiveBillingTotal } from '../utils/invoiceState'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  CLIENT_PROJECT_REPORT_SECTIONS,
  CLIENT_PROJECT_REPORT_PRESETS,
  getClientProjectReportPresetSections,
  getClientProjectReportSectionLabel,
  normalizeClientProjectReportSections,
  parseClientProjectReportPreset,
  parseClientProjectReportSections,
  type ClientProjectReportPresetKey,
  type ClientProjectReportSectionKey,
} from '../utils/clientProjectReport'

export default function ClientProjectReport() {
  const { projectId } = useParams()
  const [searchParams] = useSearchParams()

  const [selectedPreset, setSelectedPreset] = useState<ClientProjectReportPresetKey | 'custom'>(
    () => parseClientProjectReportPreset(searchParams.get('preset')),
  )
  const [selectedSections, setSelectedSections] = useState<ClientProjectReportSectionKey[]>(() =>
    searchParams.get('sections')
      ? parseClientProjectReportSections(searchParams.get('sections'))
      : getClientProjectReportPresetSections(
          parseClientProjectReportPreset(searchParams.get('preset')),
        ),
  )
  const [introNote, setIntroNote] = useState('')
  const [closingNote, setClosingNote] = useState('')

  const selectedSectionSet = useMemo(
    () => new Set(normalizeClientProjectReportSections(selectedSections)),
    [selectedSections],
  )

  const { value, loading, error, refresh } = useBuildView(
    async (provider) => {
      const [projectQueue, financeView] = await Promise.all([
        provider.services.projects.getProjectQueue({ search: projectId }),
        provider.services.finance.getFinanceOverview({ projectId }),
      ])

      const matchedProject = projectQueue.items.find((p) => p.id === projectId) ?? null

      return { project: matchedProject, finance: financeView }
    },
    [projectId],
  )

  const applyPreset = (preset: ClientProjectReportPresetKey) => {
    setSelectedPreset(preset)
    setSelectedSections(getClientProjectReportPresetSections(preset))
  }

  const toggleSection = (sectionKey: ClientProjectReportSectionKey) => {
    setSelectedSections((current) => {
      if (current.includes(sectionKey)) {
        if (current.length === 1) return current
        return current.filter((entry) => entry !== sectionKey)
      }

      return [...current, sectionKey]
    })
    setSelectedPreset('custom')
  }

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading client report" />
      </PageShell>
    )
  }

  if (!value || !value.project) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Project not found"
          detail={error ?? 'The project could not be loaded in the current provider mode.'}
          actions={
            <PageActionBar compact>
              <Link className="button" to="/projects">
                Return to Projects
              </Link>
              <button className="button button-secondary" type="button" onClick={refresh}>
                Retry
              </button>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const { project, finance } = value
  const activeInvoices = finance.invoices.filter((inv) => !isVoidedInvoice(inv))
  const totalBilled = getActiveBillingTotal(finance.invoices)
  const openBalance = getActiveOpenBalance(finance.invoices)
  const totalPaid = activeInvoices.reduce((sum, inv) => sum + inv.paidAmount, 0)
  const projectDetailPath = getProjectDetailPath(project.id, 'Phases')

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'sections',
      label: 'Sections',
      value: String(selectedSectionSet.size),
      detail: `of ${CLIENT_PROJECT_REPORT_SECTIONS.length}`,
      tone: 'info',
    },
    {
      id: 'billed',
      label: 'Total Billed',
      value: formatCurrency(totalBilled),
      detail: 'active invoices',
      tone: totalBilled > 0 ? 'info' : 'neutral',
    },
    {
      id: 'open',
      label: 'Open Balance',
      value: formatCurrency(openBalance),
      detail: 'awaiting payment',
      tone: openBalance > 0 ? 'warning' : 'success',
    },
    {
      id: 'paid',
      label: 'Paid',
      value: formatCurrency(totalPaid),
      detail: 'received',
      tone: 'success',
    },
  ]

  return (
    <PageShell className="client-project-report-page-shell">
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Client Project Report"
          subtitle={`${project.name} — client-safe project history with configurable sections. Print-ready and shareable.`}
          meta={
            <>
              <PageTag tone="info">{project.status}</PageTag>
              <PageTag tone="neutral">{project.projectType}</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() => window.print()}
              >
                Print / PDF
              </button>
              <Link className="button button-secondary" to={projectDetailPath}>
                Back to Project
              </Link>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          {/* Report config rail */}
          <ProjectsContextRail>
            <ProjectsPanelSection title="Report Preset" subtitle="Choose a starting template.">
              <div className="projects-mode-list">
                {CLIENT_PROJECT_REPORT_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    className={`projects-mode-button${selectedPreset === preset.key ? ' active' : ''}`}
                    type="button"
                    onClick={() => applyPreset(preset.key)}
                  >
                    <span>{preset.label}</span>
                  </button>
                ))}
                <button
                  className={`projects-mode-button${selectedPreset === 'custom' ? ' active' : ''}`}
                  type="button"
                  onClick={() => setSelectedPreset('custom')}
                >
                  Custom
                </button>
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Sections" subtitle="Toggle visible sections.">
              <div className="projects-mode-list">
                {CLIENT_PROJECT_REPORT_SECTIONS.map((section) => (
                  <label key={section.key} className="projects-mode-button" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedSectionSet.has(section.key)}
                      onChange={() => toggleSection(section.key)}
                      style={{ marginRight: '0.5rem' }}
                    />
                    {section.shortLabel}
                  </label>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Notes" subtitle="Optional intro and closing notes.">
              <div className="stack" style={{ gap: '0.75rem' }}>
                <textarea
                  className="input"
                  placeholder="Intro note (shown at top of report)"
                  value={introNote}
                  onChange={(event) => setIntroNote(event.target.value)}
                  rows={3}
                />
                <textarea
                  className="input"
                  placeholder="Closing note (shown at bottom of report)"
                  value={closingNote}
                  onChange={(event) => setClosingNote(event.target.value)}
                  rows={3}
                />
              </div>
            </ProjectsPanelSection>
          </ProjectsContextRail>

          {/* Report body */}
          <ProjectsActivePane
            title="Report Preview"
            subtitle={`${selectedSectionSet.size} section${selectedSectionSet.size === 1 ? '' : 's'} selected`}
          >
            <div className="client-report-body">
              {introNote.trim() ? (
                <div className="client-report-note">
                  <p>{introNote}</p>
                </div>
              ) : null}

              {selectedSectionSet.has('overview') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('overview')}</h3>
                  <PageDataRow
                    eyebrow="Project"
                    title={project.name}
                    detail={`${project.projectType} · ${project.status}`}
                    meta={
                      <>
                        <span>Client: {project.clientName ?? 'Unassigned'}</span>
                        {project.startDate ? <span>Start: {formatCompactDate(project.startDate)}</span> : null}
                        {project.targetCompletionDate ? <span>Target: {formatCompactDate(project.targetCompletionDate)}</span> : null}
                      </>
                    }
                  />
                  {project.address ? (
                    <PageDataRow eyebrow="Location" title={project.address} />
                  ) : null}
                </div>
              ) : null}

              {selectedSectionSet.has('scope') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('scope')}</h3>
                  <PageDataRow
                    eyebrow="Phases"
                    title={`${project.phases?.length ?? 0} phase${(project.phases?.length ?? 0) === 1 ? '' : 's'} tracked`}
                    detail="Phase milestones, timeline, and completion posture."
                  />
                </div>
              ) : null}

              {selectedSectionSet.has('change_orders') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('change_orders')}</h3>
                  {finance.summary.approvedChangeOrders > 0 ? (
                    <PageDataRow
                      eyebrow="Approved COs"
                      title={formatCurrency(finance.summary.approvedChangeOrders)}
                      detail="Total approved change order value on this project."
                    />
                  ) : (
                    <p className="client-report-empty">No approved change orders.</p>
                  )}
                </div>
              ) : null}

              {selectedSectionSet.has('billing') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('billing')}</h3>
                  {activeInvoices.length ? (
                    activeInvoices.slice(0, 15).map((invoice) => (
                      <PageDataRow
                        key={invoice.id}
                        eyebrow={invoice.invoiceNumber}
                        title={invoice.title}
                        detail={`${invoice.status} · Issued ${formatCompactDate(invoice.issueDate)}`}
                        meta={
                          <>
                            <span>Amount: {formatCurrency(invoice.amount)}</span>
                            <span>Paid: {formatCurrency(invoice.paidAmount)}</span>
                            <PageTag tone={getInvoiceStatusTone(invoice.status)}>{invoice.status}</PageTag>
                          </>
                        }
                      />
                    ))
                  ) : (
                    <p className="client-report-empty">No invoices on record.</p>
                  )}
                </div>
              ) : null}

              {selectedSectionSet.has('payments') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('payments')}</h3>
                  {finance.payments.length ? (
                    finance.payments.slice(0, 15).map((payment) => (
                      <PageDataRow
                        key={payment.id}
                        eyebrow={payment.method}
                        title={formatCurrency(payment.amount)}
                        detail={`Received ${formatCompactDate(payment.receivedDate)}`}
                      />
                    ))
                  ) : (
                    <p className="client-report-empty">No payments recorded.</p>
                  )}
                </div>
              ) : null}

              {selectedSectionSet.has('selections') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('selections')}</h3>
                  <p className="client-report-empty">Selections data will populate once the Selections module is wired.</p>
                </div>
              ) : null}

              {selectedSectionSet.has('permits') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('permits')}</h3>
                  <PageDataRow
                    eyebrow="Permit & Inspection Status"
                    title="Tracked in the project workspace"
                    detail="Permits and inspections surface here once the permits service is connected."
                  />
                </div>
              ) : null}

              {selectedSectionSet.has('punch') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('punch')}</h3>
                  <PageDataRow
                    eyebrow="Punch List"
                    title="Client-visible punch items"
                    detail="Open and resolved punch items will appear here once the punch module populates project-level data."
                  />
                </div>
              ) : null}

              {selectedSectionSet.has('communications') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('communications')}</h3>
                  <p className="client-report-empty">Communication timeline will populate from the Communications module.</p>
                </div>
              ) : null}

              {selectedSectionSet.has('closeout') ? (
                <div className="client-report-section">
                  <h3>{getClientProjectReportSectionLabel('closeout')}</h3>
                  <PageDataRow
                    eyebrow="Closeout"
                    title="Turnover readiness"
                    detail="Closeout checklist status and final turnover posture."
                  />
                </div>
              ) : null}

              {closingNote.trim() ? (
                <div className="client-report-note">
                  <p>{closingNote}</p>
                </div>
              ) : null}
            </div>
          </ProjectsActivePane>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
