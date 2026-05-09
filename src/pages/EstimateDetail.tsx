import React, { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Card from '../components/Card'
import AllowanceManager from '../components/estimates/AllowanceManager'
import AlternateManager from '../components/estimates/AlternateManager'
import AssumptionsExclusionsPanel from '../components/estimates/AssumptionsExclusionsPanel'
import CustomerProposalPdfRenderer from '../components/estimates/CustomerProposalPdfRenderer'
import CustomerVisibilityControls from '../components/estimates/CustomerVisibilityControls'
import EstimateExcelExporter from '../components/estimates/EstimateExcelExporter'
import EstimateGroupCard from '../components/estimates/EstimateGroupCard'
import EstimateHeaderCard from '../components/estimates/EstimateHeaderCard'
import EstimateSummaryStrip from '../components/estimates/EstimateSummaryStrip'
import InternalEstimatePdfRenderer from '../components/estimates/InternalEstimatePdfRenderer'
import MarkupEditor from '../components/estimates/MarkupEditor'
import VendorQuoteImportPanel from '../components/estimates/VendorQuoteImportPanel'
import EstimateBillingHandoff from '../components/finance/EstimateBillingHandoff'
import {
  PageActionBar,
  PageDataRow,
  PageHero,
  PageInlineState,
  PageSection,
  PageShell,
  PageSplitLayout,
  PageStatePanel,
  PageTag,
} from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import type { BuildEstimateVersionRecord } from '../lib/data/backendTypes'
import { formatCompactDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getEstimateWorkspacePath,
  getPreconstructionDetailPath,
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'

export default function EstimateDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const scopedClientId = searchParams.get('client') ?? undefined
  const scopedPreconstructionId = searchParams.get('preconstruction') ?? undefined
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null)
  const [customerView, setCustomerView] = useState(false)

  const { value, loading, error, refresh } = useBuildView(
    (provider) =>
      provider.services.estimates.getEstimateWorkspace({
        projectId: scopedProjectId,
        clientId: scopedClientId,
      }),
    [scopedProjectId, scopedClientId],
  )

  const selectedItem =
    value?.items.find((item) => item.estimate.id === id) ??
    (scopedPreconstructionId
      ? value?.items.find(
          (item) => item.estimate.linkedPreconstructionId === scopedPreconstructionId,
        )
      : null) ??
    null

  useEffect(() => {
    if (!selectedItem) {
      return
    }

    if (
      !selectedVersionId ||
      !selectedItem.estimate.versions.some((version) => version.id === selectedVersionId)
    ) {
      setSelectedVersionId(selectedItem.activeVersion.id)
    }
  }, [selectedItem, selectedVersionId])

  if (!id) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Route State"
          title="Estimator workspace could not open"
          detail="An estimate id is required before the routed estimator workspace can load."
          actions={
            <PageActionBar compact>
              <Link className="button" to="/estimates">
                Back To Estimator
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading estimate details" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Estimate detail is not available in the current provider mode"
          detail={
            error ??
            'The embedded estimator could not return the selected estimate workspace in the current local mode.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
              <Link className="button button-secondary" to="/estimates">
                Estimator Queue
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  if (!selectedItem) {
    return (
      <PageShell>
        <PageStatePanel
          kind="no-results"
          eyebrow="Estimator Workspace"
          title="This estimate is not visible in the current scope"
          detail="The selected estimate may not be staged locally yet, or the current scoped project/client context is filtering it out."
          actions={
            <PageActionBar compact>
              <Link
                className="button"
                to={getEstimateWorkspacePath({
                  projectId: scopedProjectId,
                  clientId: scopedClientId,
                  preconstructionId: scopedPreconstructionId,
                })}
              >
                Estimator Queue
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const activeVersion: BuildEstimateVersionRecord =
    selectedItem.estimate.versions.find((version) => version.id === selectedVersionId) ??
    selectedItem.activeVersion

  const linkedProject = selectedItem.linkedProject
  const linkedClient = selectedItem.linkedClient
  const vendorQuotes = selectedItem.linkedVendorQuotes
  const estimateQueuePath = getEstimateWorkspacePath({
    projectId: selectedItem.estimate.projectId ?? scopedProjectId,
    clientId: selectedItem.estimate.clientId ?? scopedClientId,
    preconstructionId:
      selectedItem.estimate.linkedPreconstructionId ?? scopedPreconstructionId,
  })
  const rightRail = (
    <div className="page-rail-stack">
      <CustomerVisibilityControls item={selectedItem} activeVersion={activeVersion} />
      <VendorQuoteImportPanel item={selectedItem} />
      <MarkupEditor item={selectedItem} activeVersion={activeVersion} />
      <CustomerProposalPdfRenderer item={selectedItem} />
      <InternalEstimatePdfRenderer item={selectedItem} />
      <EstimateExcelExporter item={selectedItem} />
      <Card
        title="Workflow Paths"
        subtitle="Keep estimating tied back to project, preconstruction, finance, and records instead of becoming a detached pricing island."
      >
        <div className="stack">
          {selectedItem.workflowPaths.map((path) => (
            <PageDataRow
              key={path.id}
              to={path.route}
              title={<strong>{path.label}</strong>}
              detail={path.detail}
              side={
                <PageTag tone={path.status === 'ready' ? 'success' : path.status === 'watch' ? 'warning' : 'danger'}>
                  {path.status}
                </PageTag>
              }
            />
          ))}
        </div>
      </Card>
    </div>
  )

  return (
    <PageShell>
      <PageHero
        eyebrow="Projects"
        title={selectedItem.estimate.title}
        description={
          selectedItem.internalBudgetMode
            ? 'This estimate is serving internal budget and rehab planning posture first, so customer proposal output stays optional while grouped scope still supports later project budget comparison.'
            : 'This estimate keeps grouped Build pricing, internal cost, sell totals, quote support, and customer proposal posture in one routed contractor workspace.'
        }
        actions={
          <PageActionBar>
            <Link className="button" to={estimateQueuePath}>
              Estimator Queue
            </Link>
            {linkedProject ? (
              <Link className="button button-secondary" to={getProjectDetailPath(linkedProject.id, 'Estimating')}>
                Open Project
              </Link>
            ) : null}
            {selectedItem.estimate.linkedPreconstructionId ? (
              <Link
                className="button button-secondary"
                to={getPreconstructionDetailPath(
                  selectedItem.estimate.linkedPreconstructionId,
                  selectedItem.estimate.clientId ?? undefined,
                )}
              >
                Preconstruction
              </Link>
            ) : null}
            <button
              className={customerView ? 'button button-secondary' : 'button'}
              type="button"
              onClick={() => setCustomerView(false)}
            >
              Internal View
            </button>
            <button
              className={customerView ? 'button' : 'button button-secondary'}
              type="button"
              onClick={() => setCustomerView(true)}
            >
              Customer / Budget View
            </button>
          </PageActionBar>
        }
      >
        <EstimateSummaryStrip item={selectedItem} activeVersion={activeVersion} customerView={customerView} />
      </PageHero>

      <PageSplitLayout
        main={
          <div className="page-stack">
            <EstimateHeaderCard
              item={selectedItem}
              activeVersion={activeVersion}
              selectedVersionId={selectedVersionId ?? selectedItem.activeVersion.id}
              onVersionChange={setSelectedVersionId}
            />

            <PageSection
              eyebrow="Estimate Builder"
              title="Grouped scope builder"
              description="Build groups can follow phase, division, room/area, or budget-bucket logic without inheriting electrical-first structure."
            >
              <div className="stack">
                {activeVersion.scopeGroups.map((group) => (
                  <EstimateGroupCard
                    key={group.id}
                    group={group}
                    vendorQuotes={vendorQuotes}
                    customerView={customerView}
                  />
                ))}
              </div>
            </PageSection>

            <PageSection
              eyebrow="Estimate Controls"
              title="Allowances, alternates, and scope framing"
              description="Allowances, alternates, assumptions, and exclusions stay structured enough for proposals, budgets, and later variance analysis."
            >
              <div className="detail-card-grid">
                <AllowanceManager version={activeVersion} customerView={customerView} />
                <AlternateManager version={activeVersion} customerView={customerView} />
              </div>
              <AssumptionsExclusionsPanel version={activeVersion} customerView={customerView} />
            </PageSection>

            {linkedProject ? (
              <PageSection
                eyebrow="Project Handoff"
                title="Budget and workflow continuity"
                description="Estimates stay separate from actuals, but approved pricing should still guide project budgeting, billing, and later variance review."
              >
                <div className="detail-card-grid">
                  <EstimateBillingHandoff
                    projectId={linkedProject.id}
                    projectName={linkedProject.name}
                    financialMode={linkedProject.financialMode}
                  />
                  <Card
                    title="Project Continuity"
                    subtitle="Keep estimator outputs feeding project-side budget and record lanes without collapsing estimating into finance."
                  >
                    <div className="stack">
                      <PageDataRow
                        to={getProjectDetailPath(linkedProject.id, 'Budget')}
                        title={<strong>Project budget baseline</strong>}
                        detail="Carry approved estimate posture into project budget and later actual-vs-estimate comparison."
                        meta={
                          <>
                            <span>{linkedProject.financialMode}</span>
                            <span>{linkedProject.projectTypeDetail}</span>
                          </>
                        }
                        side={<PageTag tone="warning">budget</PageTag>}
                      />
                      <PageDataRow
                        to={getProjectScopedModulePath('/documents', linkedProject.id)}
                        title={<strong>Estimate records</strong>}
                        detail="Keep quote packets, internal PDFs, proposal PDFs, and Excel output visible beside project records."
                        meta={<span>{formatCompactDate(activeVersion.pricingDate)}</span>}
                        side={<PageTag tone="info">docs</PageTag>}
                      />
                    </div>
                  </Card>
                </div>
              </PageSection>
            ) : null}
          </div>
        }
        side={rightRail}
      />

      {linkedClient && !linkedProject ? (
        <PageSection
          eyebrow="Client / Owner Context"
          title="Relationship follow-through"
          description="Not every Build estimate becomes a live project immediately. Keep owner or investor context visible while pricing is still being shaped."
        >
          <Card
            title={linkedClient.name}
            subtitle="Current linked client or owner context for this estimate."
          >
            <div className="stack">
              <PageInlineState
                tone="info"
                title={`${linkedClient.type} relationship`}
                detail={`Preferred contact: ${linkedClient.preferredContactMethod} · last activity ${formatCompactDate(linkedClient.lastTouchDate)}`}
              />
              <PageActionBar compact>
                <Link className="button button-secondary" to={`/clients/${linkedClient.id}`}>
                  Open Client Context
                </Link>
              </PageActionBar>
            </div>
          </Card>
        </PageSection>
      ) : null}
    </PageShell>
  )
}
