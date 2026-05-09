import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../../lib/toast/ToastContext'
import { PageTag } from '../page/PageKit'
import Badge from '../Badge'
import {
  financialModeOptions,
  projectTypeOptions,
} from '../../utils/projectFinancialMode'
import { formatCurrency } from '../../utils/format'
import type { ProjectFinancialMode, ProjectType } from '../../data/types'
import { useBuildDataProvider } from '../../lib/providers/BuildDataContext'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface WizardValues {
  /* Step 1 — basics */
  projectName: string
  clientName: string
  clientPhone: string
  clientEmail: string
  jobAddress: string
  projectType: ProjectType
  financialMode: ProjectFinancialMode

  /* Step 2 — scope & budget */
  scopeSummary: string
  expectedRevenue: number
  depositTarget: number
  projectBudget: number
  purchasePrice: number
  estimatedSalePrice: number
  holdingCostBudget: number
  contingencyTarget: number
  targetStartDate: string
  expectedDurationDays: number
}

const INITIAL: WizardValues = {
  projectName: '',
  clientName: '',
  clientPhone: '',
  clientEmail: '',
  jobAddress: '',
  projectType: 'Remodel',
  financialMode: 'Revenue Project',
  scopeSummary: '',
  expectedRevenue: 0,
  depositTarget: 0,
  projectBudget: 0,
  purchasePrice: 0,
  estimatedSalePrice: 0,
  holdingCostBudget: 0,
  contingencyTarget: 0,
  targetStartDate: '',
  expectedDurationDays: 30,
}

type Step = 1 | 2 | 3

const STEP_META: Record<Step, { label: string; eyebrow: string; detail: string }> = {
  1: {
    label: 'Project Basics',
    eyebrow: 'Step 1 of 3',
    detail: 'Name the project, identify the client, and set the project type.',
  },
  2: {
    label: 'Scope & Budget',
    eyebrow: 'Step 2 of 3',
    detail: 'Describe the scope and set initial budget or revenue targets.',
  },
  3: {
    label: 'Review & Create',
    eyebrow: 'Step 3 of 3',
    detail: 'Confirm the details and create the project.',
  },
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function NewProjectWizard({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const provider = useBuildDataProvider()
  const [step, setStep] = useState<Step>(1)
  const [values, setValues] = useState<WizardValues>({ ...INITIAL })
  const [created, setCreated] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null)
  const backdropRef = useRef<HTMLDivElement>(null)

  const set = useCallback(
    <K extends keyof WizardValues>(key: K, value: WizardValues[K]) =>
      setValues((prev) => ({ ...prev, [key]: value })),
    [],
  )

  const setNum = useCallback(
    (key: keyof WizardValues, raw: string) => {
      const parsed = parseFloat(raw.replace(/[^0-9.-]/g, ''))
      set(key, isNaN(parsed) ? 0 : parsed)
    },
    [set],
  )

  /* Close on Escape */
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  /* Close on backdrop click */
  const handleBackdropClick = useCallback(
    (event: React.MouseEvent) => {
      if (event.target === backdropRef.current) onClose()
    },
    [onClose],
  )

  const supportsRevenue = values.financialMode !== 'Budget-Only Project'
  const supportsBudget = values.financialMode !== 'Revenue Project'
  const projectedOutcome = supportsBudget
    ? values.estimatedSalePrice -
      values.purchasePrice -
      values.projectBudget -
      values.holdingCostBudget -
      values.contingencyTarget
    : 0

  const canAdvance = useMemo(() => {
    if (step === 1) return values.projectName.trim().length > 0
    if (step === 2) return true
    return true
  }, [step, values.projectName])

  const handleCreate = useCallback(async () => {
    setCreateError(null)
    try {
      const project = await provider.services.projects.createProject({
        name: values.projectName,
        clientName: values.clientName,
        clientPhone: values.clientPhone || undefined,
        clientEmail: values.clientEmail || undefined,
        address: values.jobAddress,
        projectType: values.projectType,
        financialMode: values.financialMode,
        scopeSummary: values.scopeSummary || undefined,
        expectedRevenue: values.expectedRevenue || undefined,
        depositTarget: values.depositTarget || undefined,
        projectBudget: values.projectBudget || undefined,
        purchasePrice: values.purchasePrice || undefined,
        estimatedSalePrice: values.estimatedSalePrice || undefined,
        holdingCostBudget: values.holdingCostBudget || undefined,
        contingencyTarget: values.contingencyTarget || undefined,
        targetStartDate: values.targetStartDate || undefined,
        expectedDurationDays: values.expectedDurationDays || undefined,
      })
      setCreatedProjectId(project.id)
      setCreated(true)
      toast.success(`Project "${values.projectName}" created successfully`)
      setTimeout(() => {
        onClose()
        navigate(`/projects/${project.id}`)
      }, 1200)
    } catch (error) {
      setCreateError(
        error instanceof Error
          ? error.message
          : 'Could not create project. Try again or check the provider mode.',
      )
    }
  }, [navigate, onClose, provider, values])

  /* ---------------------------------------------------------------- */
  /*  Step content                                                     */
  /* ---------------------------------------------------------------- */

  const stepContent = (() => {
    if (step === 1) {
      return (
        <div className="wizard-form-grid">
          <label className="wizard-field wizard-field-span">
            <span className="wizard-field-label">Project name</span>
            <input
              className="wizard-input"
              value={values.projectName}
              onChange={(e) => set('projectName', e.target.value)}
              placeholder="e.g. 42 Maple — Kitchen & Bath Remodel"
              autoFocus
            />
            <span className="wizard-field-hint">
              Give it a name you'll recognise in your project list.
            </span>
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Client name</span>
            <input
              className="wizard-input"
              value={values.clientName}
              onChange={(e) => set('clientName', e.target.value)}
              placeholder="John & Jane Doe"
            />
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Client phone</span>
            <input
              className="wizard-input"
              value={values.clientPhone}
              onChange={(e) => set('clientPhone', e.target.value)}
              placeholder="(518) 555-0100"
            />
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Client email</span>
            <input
              className="wizard-input"
              type="email"
              value={values.clientEmail}
              onChange={(e) => set('clientEmail', e.target.value)}
              placeholder="client@example.com"
            />
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Job address</span>
            <input
              className="wizard-input"
              value={values.jobAddress}
              onChange={(e) => set('jobAddress', e.target.value)}
              placeholder="42 Maple Ave, Glenville, NY 12302"
            />
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Project type</span>
            <select
              className="wizard-select"
              value={values.projectType}
              onChange={(e) => set('projectType', e.target.value as ProjectType)}
            >
              {projectTypeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="wizard-field-hint">
              This shapes the financial modules and scope templates available later.
            </span>
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Financial mode</span>
            <select
              className="wizard-select"
              value={values.financialMode}
              onChange={(e) => set('financialMode', e.target.value as ProjectFinancialMode)}
            >
              {financialModeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="wizard-field-hint">
              {values.financialMode === 'Revenue Project'
                ? 'You bill clients — tracks contract value, invoicing, and receivables.'
                : values.financialMode === 'Budget-Only Project'
                  ? 'No client billing — tracks purchase, rehab budget, holding costs, and projected outcome.'
                  : 'Both client billing and budget tracking — common for owner-builder or cost-plus work.'}
            </span>
          </label>
        </div>
      )
    }

    if (step === 2) {
      return (
        <div className="wizard-form-grid">
          <label className="wizard-field wizard-field-span">
            <span className="wizard-field-label">Scope summary</span>
            <textarea
              className="wizard-textarea"
              rows={4}
              value={values.scopeSummary}
              onChange={(e) => set('scopeSummary', e.target.value)}
              placeholder="Describe the work: trades involved, major scope items, owner goals, and any known constraints."
            />
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Target start date</span>
            <input
              className="wizard-input"
              type="date"
              value={values.targetStartDate}
              onChange={(e) => set('targetStartDate', e.target.value)}
            />
          </label>

          <label className="wizard-field">
            <span className="wizard-field-label">Expected duration (days)</span>
            <input
              className="wizard-input"
              type="number"
              min={1}
              value={values.expectedDurationDays}
              onChange={(e) => setNum('expectedDurationDays', e.target.value)}
            />
          </label>

          {supportsRevenue ? (
            <>
              <label className="wizard-field">
                <span className="wizard-field-label">Expected contract value</span>
                <input
                  className="wizard-input"
                  type="number"
                  min={0}
                  value={values.expectedRevenue || ''}
                  onChange={(e) => setNum('expectedRevenue', e.target.value)}
                  placeholder="$0"
                />
              </label>
              <label className="wizard-field">
                <span className="wizard-field-label">Deposit target</span>
                <input
                  className="wizard-input"
                  type="number"
                  min={0}
                  value={values.depositTarget || ''}
                  onChange={(e) => setNum('depositTarget', e.target.value)}
                  placeholder="$0"
                />
              </label>
            </>
          ) : null}

          {supportsBudget ? (
            <>
              <div className="wizard-section-divider">
                <span>Budget & Acquisition</span>
              </div>
              <label className="wizard-field">
                <span className="wizard-field-label">Project budget (rehab)</span>
                <input
                  className="wizard-input"
                  type="number"
                  min={0}
                  value={values.projectBudget || ''}
                  onChange={(e) => setNum('projectBudget', e.target.value)}
                  placeholder="$0"
                />
              </label>
              <label className="wizard-field">
                <span className="wizard-field-label">Purchase price</span>
                <input
                  className="wizard-input"
                  type="number"
                  min={0}
                  value={values.purchasePrice || ''}
                  onChange={(e) => setNum('purchasePrice', e.target.value)}
                  placeholder="$0"
                />
              </label>
              <label className="wizard-field">
                <span className="wizard-field-label">Holding cost budget</span>
                <input
                  className="wizard-input"
                  type="number"
                  min={0}
                  value={values.holdingCostBudget || ''}
                  onChange={(e) => setNum('holdingCostBudget', e.target.value)}
                  placeholder="$0"
                />
              </label>
              <label className="wizard-field">
                <span className="wizard-field-label">Contingency</span>
                <input
                  className="wizard-input"
                  type="number"
                  min={0}
                  value={values.contingencyTarget || ''}
                  onChange={(e) => setNum('contingencyTarget', e.target.value)}
                  placeholder="$0"
                />
              </label>
              <label className="wizard-field">
                <span className="wizard-field-label">Estimated sale price</span>
                <input
                  className="wizard-input"
                  type="number"
                  min={0}
                  value={values.estimatedSalePrice || ''}
                  onChange={(e) => setNum('estimatedSalePrice', e.target.value)}
                  placeholder="$0"
                />
              </label>
            </>
          ) : null}
        </div>
      )
    }

    /* Step 3 — review */
    return (
      <div className="wizard-review">
        {created ? (
          <div className="wizard-success">
            <div className="wizard-success-icon">&#10003;</div>
            <strong>Project created</strong>
            <p>Opening your new project…</p>
          </div>
        ) : (
          <>
            <div className="wizard-review-section">
              <h4>Project</h4>
              <div className="wizard-review-grid">
                <div>
                  <span>Name</span>
                  <strong>{values.projectName || '—'}</strong>
                </div>
                <div>
                  <span>Client</span>
                  <strong>{values.clientName || '—'}</strong>
                </div>
                <div>
                  <span>Address</span>
                  <strong>{values.jobAddress || '—'}</strong>
                </div>
                <div>
                  <span>Type</span>
                  <strong>
                    <PageTag tone="neutral">{values.projectType}</PageTag>
                  </strong>
                </div>
                <div>
                  <span>Financial mode</span>
                  <strong>
                    <PageTag tone="info">{values.financialMode}</PageTag>
                  </strong>
                </div>
                <div>
                  <span>Duration</span>
                  <strong>{values.expectedDurationDays} days</strong>
                </div>
              </div>
            </div>

            {values.scopeSummary ? (
              <div className="wizard-review-section">
                <h4>Scope</h4>
                <p className="wizard-review-scope">{values.scopeSummary}</p>
              </div>
            ) : null}

            <div className="wizard-review-section">
              <h4>Financial Setup</h4>
              <div className="wizard-review-grid">
                {supportsRevenue ? (
                  <>
                    <div>
                      <span>Expected revenue</span>
                      <strong>{formatCurrency(values.expectedRevenue)}</strong>
                    </div>
                    <div>
                      <span>Deposit target</span>
                      <strong>{formatCurrency(values.depositTarget)}</strong>
                    </div>
                  </>
                ) : null}
                {supportsBudget ? (
                  <>
                    <div>
                      <span>Rehab budget</span>
                      <strong>{formatCurrency(values.projectBudget)}</strong>
                    </div>
                    <div>
                      <span>Purchase price</span>
                      <strong>{formatCurrency(values.purchasePrice)}</strong>
                    </div>
                    <div>
                      <span>Holding costs</span>
                      <strong>{formatCurrency(values.holdingCostBudget)}</strong>
                    </div>
                    <div>
                      <span>Sale price</span>
                      <strong>{formatCurrency(values.estimatedSalePrice)}</strong>
                    </div>
                    <div>
                      <span>Projected outcome</span>
                      <strong>
                        <Badge tone={projectedOutcome >= 0 ? 'success' : 'danger'}>
                          {formatCurrency(projectedOutcome)}
                        </Badge>
                      </strong>
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            <div className="wizard-review-note">
              <Badge tone="info">mock</Badge>
              <span>
                This project will be created in the local mock provider. Once Supabase auth is active,
                projects will persist to the live database.
              </span>
            </div>

            {createError ? (
              <div className="wizard-review-note">
                <Badge tone="danger">error</Badge>
                <span>{createError}</span>
              </div>
            ) : null}
          </>
        )}
      </div>
    )
  })()

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  const meta = STEP_META[step]

  return (
    <div className="wizard-backdrop" ref={backdropRef} onClick={handleBackdropClick}>
      <div className="wizard-modal" role="dialog" aria-label="New project wizard">
        {/* Header */}
        <div className="wizard-header">
          <div className="wizard-header-text">
            <span className="wizard-eyebrow">{meta.eyebrow}</span>
            <h2 className="wizard-title">{meta.label}</h2>
            <p className="wizard-detail">{meta.detail}</p>
          </div>
          <button className="wizard-close" type="button" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>

        {/* Step indicator */}
        <div className="wizard-steps">
          {([1, 2, 3] as Step[]).map((s) => (
            <button
              key={s}
              type="button"
              className={`wizard-step-dot${s === step ? ' active' : ''}${s < step ? ' done' : ''}`}
              onClick={() => {
                if (s < step) setStep(s)
              }}
              disabled={s > step}
            >
              <span className="wizard-step-number">{s < step ? '✓' : s}</span>
              <span className="wizard-step-label">{STEP_META[s].label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="wizard-body">{stepContent}</div>

        {/* Footer */}
        {!created ? (
          <div className="wizard-footer">
            {step > 1 ? (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setStep((step - 1) as Step)}
              >
                Back
              </button>
            ) : (
              <button className="button button-secondary" type="button" onClick={onClose}>
                Cancel
              </button>
            )}
            {step < 3 ? (
              <button
                className="button"
                type="button"
                disabled={!canAdvance}
                onClick={() => setStep((step + 1) as Step)}
              >
                Continue
              </button>
            ) : (
              <button className="button" type="button" onClick={handleCreate}>
                Create Project
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
