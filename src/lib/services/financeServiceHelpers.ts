import type {
  FinanceOverviewView,
  FinanceProjectDrilldownView,
  FinanceTransactionFeedItem,
} from './contracts'
import type {
  BuildActivityEventRecord,
  BuildChangeOrderAggregate,
  BuildCollectionFollowUpDraft,
  BuildDocumentAggregate,
  BuildExpenseCostType,
  BuildExpenseRecord,
  BuildFinanceAggregate,
  BuildFinanceReportDraft,
  BuildInvoiceRecord,
  BuildPaymentRecord,
  BuildProjectAggregate,
  WorkspaceDefaultsRecord,
} from '../data/backendTypes'
import { TODAY, WEEK_START, WEEK_END, buildPresetCoverageStatus, buildPresetPreviewItems } from './serviceConstants'
import { formatCurrency } from '../../utils/format'
import {
  getProjectAcquisitionTotal,
  getProjectBudgetTarget,
  getProjectCarryingCostActual,
  getProjectCarryingCostBudget,
  getProjectDispositionCosts,
  getProjectDispositionTarget,
  getProjectActualOutcomeValue,
  getProjectOutcomeValue,
  getProjectProfitValue,
  getProjectRevenueTarget,
  supportsRevenueTracking,
} from '../../utils/projectFinancialMode'

export function getInvoiceRemaining(invoice: BuildInvoiceRecord) {
  return Math.max(invoice.amount - invoice.paidAmount, 0)
}

export function getInvoiceAgingLabel(
  invoice: BuildInvoiceRecord,
): 'Current' | 'Due Soon' | 'Overdue' {
  if (invoice.dueDate < TODAY && getInvoiceRemaining(invoice) > 0) {
    return 'Overdue'
  }

  if (invoice.dueDate <= WEEK_END && getInvoiceRemaining(invoice) > 0) {
    return 'Due Soon'
  }

  return 'Current'
}

export function getExpenseTone(
  costType: BuildExpenseCostType,
): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  if (costType === 'labor') return 'info'
  if (costType === 'materials') return 'warning'
  if (costType === 'subcontractor') return 'success'
  return 'neutral'
}

export function buildFinanceCategoryBreakdown(
  financeRows: BuildFinanceAggregate[],
): FinanceOverviewView['categoryBreakdown'] {
  const categoryMap = new Map<
    string,
    {
      label: string
      estimated: number
      committed: number
      actual: number
      costType: BuildExpenseCostType
    }
  >()

  financeRows.forEach((entry) => {
    entry.snapshot.categories.forEach((category) => {
      const existing = categoryMap.get(category.label)
      const costType =
        category.label === 'Labor'
          ? 'labor'
          : category.label === 'Materials'
            ? 'materials'
            : category.label === 'Subcontractors'
              ? 'subcontractor'
              : category.label === 'Permits / Fees'
                ? 'permits-fees'
                : category.label === 'Allowances'
                  ? 'allowance'
                  : category.label === 'Equipment Rental'
                    ? 'equipment'
                    : 'misc'

      if (existing) {
        existing.estimated += category.estimated
        existing.committed += category.committed
        existing.actual += category.actual
        return
      }

      categoryMap.set(category.label, {
        label: category.label,
        estimated: category.estimated,
        committed: category.committed,
        actual: category.actual,
        costType,
      })
    })
  })

  return [...categoryMap.values()]
    .map((entry) => {
      const variance = entry.estimated - entry.actual

      return {
        ...entry,
        variance,
        status:
          variance < 0
            ? ('over' as const)
            : variance <= entry.estimated * 0.1
              ? ('watch' as const)
              : ('healthy' as const),
      }
    })
    .sort((left, right) => right.actual - left.actual)
}

export function buildFinanceProjectSnapshots(
  projects: BuildProjectAggregate[],
  financeRows: BuildFinanceAggregate[],
  invoices: BuildInvoiceRecord[],
): FinanceOverviewView['projectSnapshots'] {
  const financeMap = new Map(financeRows.map((entry) => [entry.projectId, entry]))

  return projects
    .map((project) => {
      const finance = financeMap.get(project.id)

      if (!finance) {
        return null
      }

      const projectInvoices = invoices.filter((invoice) => invoice.projectId === project.id)
      const openInvoices = projectInvoices.filter(
        (invoice) => getInvoiceRemaining(invoice) > 0 && invoice.status !== 'paid',
      )
      const invoiced = projectInvoices.reduce((total, invoice) => total + invoice.amount, 0)
      const received = projectInvoices.reduce((total, invoice) => total + invoice.paidAmount, 0)
      const contractTotal = getProjectRevenueTarget(project.finance)
      const projectBudget = getProjectBudgetTarget(project.finance)
      const profitValue = getProjectProfitValue(project)
      const grossMargin =
        supportsRevenueTracking(project.financialMode) && contractTotal > 0
          ? profitValue / contractTotal
          : projectBudget > 0
            ? profitValue / projectBudget
            : 0
      const laborActual =
        finance.snapshot.categories.find((category) => category.label === 'Labor')?.actual ?? 0
      const materialActual =
        finance.snapshot.categories.find((category) => category.label === 'Materials')?.actual ?? 0
      const subcontractorActual =
        finance.snapshot.categories.find((category) => category.label === 'Subcontractors')
          ?.actual ?? 0
      const invoiceStatus =
        projectInvoices.some((invoice) => invoice.status === 'draft')
          ? ('needs-billing' as const)
          : openInvoices.some((invoice) => getInvoiceAgingLabel(invoice) === 'Overdue')
            ? ('watch' as const)
            : ('healthy' as const)

      return {
        projectId: project.id,
        projectName: project.name,
        clientName: project.clientName,
        projectType: project.projectType,
        projectTypeDetail: project.projectTypeDetail,
        financialMode: project.financialMode,
        status: project.status,
        currentPhase: project.currentPhase,
        contractValue: finance.snapshot.contractValue,
        projectBudget,
        approvedChangeOrders: finance.snapshot.approvedChangeOrderValue,
        invoiced,
        received,
        openBalance: finance.snapshot.outstandingReceivables,
        estimatedCost: finance.snapshot.estimatedCost,
        committedCost: finance.snapshot.committedCost,
        actualCost: finance.snapshot.actualCost,
        projectedGrossProfit: profitValue,
        grossMargin,
        budgetUsedPercent: project.budgetUsedPercent,
        laborActual,
        materialActual,
        subcontractorActual,
        invoiceStatus,
        reportReady: projectInvoices.some((invoice) => invoice.printReady),
        printReady: projectInvoices.every((invoice) => invoice.printReady || invoice.status === 'draft'),
        attentionNote:
          project.financialMode === 'Budget-Only Project'
            ? 'Budget-only rehab posture is active, so spend, remaining budget, and investment watch matter more than invoicing.'
            : invoiceStatus === 'needs-billing'
            ? 'Draft billing or approved scope is still waiting to be released.'
            : invoiceStatus === 'watch'
              ? project.financialMode === 'Hybrid Project'
                ? 'Collections follow-up is still visible beside the project budget.'
                : 'Collections follow-up is still needed on this job.'
              : project.financialMode === 'Hybrid Project'
                ? 'Revenue and budget posture are currently stable together.'
                : 'Billing posture is currently stable.',
      }
    })
    .filter(Boolean)
    .sort(
      (left, right) =>
        Math.max(right!.openBalance, right!.projectBudget) -
        Math.max(left!.openBalance, left!.projectBudget),
    ) as FinanceOverviewView['projectSnapshots']
}

export function buildFinanceReportPacks(
  reportDrafts: BuildFinanceReportDraft[],
  summary: FinanceOverviewView['summary'],
  collectionSummary: FinanceOverviewView['collectionSummary'],
): FinanceOverviewView['reportPacks'] {
  return reportDrafts
    .map((report) => {
      if (report.id === 'report-collections-packet') {
        return {
          ...report,
          detail:
            collectionSummary.overdueInvoices > 0
              ? 'Overdue invoices are present, so this packet should be prepared for PM/accounting follow-up.'
              : report.detail,
        }
      }

      if (report.id === 'report-owner-billing-pack') {
        return {
          ...report,
          detail:
            summary.pendingInvoiceValue > 0
              ? 'Draft invoice material is available and waiting for a future packet workflow.'
              : report.detail,
        }
      }

      return report
    })
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
}

export function buildCollectionLane(
  invoices: BuildInvoiceRecord[],
  payments: BuildPaymentRecord[],
  followUps: BuildCollectionFollowUpDraft[],
): FinanceOverviewView['collectionLane'] {
  return invoices
    .filter((invoice) => invoice.status !== 'paid')
    .map((invoice) => {
      const agingLabel = getInvoiceAgingLabel(invoice)
      const remainingBalance = getInvoiceRemaining(invoice)
      const lastPayment = payments
        .filter((payment) => payment.invoiceId === invoice.id)
        .sort((left, right) => right.receivedDate.localeCompare(left.receivedDate))[0]
      const followUp = followUps.find((entry) => entry.invoiceId === invoice.id) ?? null

      return {
        invoice,
        remainingBalance,
        agingLabel,
        tone:
          agingLabel === 'Overdue'
            ? ('danger' as const)
            : agingLabel === 'Due Soon'
              ? ('warning' as const)
              : ('info' as const),
        followUp,
        lastPaymentDate: lastPayment?.receivedDate,
      }
    })
    .sort((left, right) => {
      const leftDate = left.followUp?.nextActionDate ?? left.invoice.dueDate
      const rightDate = right.followUp?.nextActionDate ?? right.invoice.dueDate

      if (left.remainingBalance !== right.remainingBalance) {
        return right.remainingBalance - left.remainingBalance
      }

      return leftDate.localeCompare(rightDate)
    })
}

export function buildCollectionSummary(
  invoices: BuildInvoiceRecord[],
  collectionLane: FinanceOverviewView['collectionLane'],
  followUps: BuildCollectionFollowUpDraft[],
): FinanceOverviewView['collectionSummary'] {
  return {
    openInvoices: invoices.filter((invoice) => invoice.status !== 'paid').length,
    overdueInvoices: invoices.filter((invoice) => invoice.status === 'overdue').length,
    dueSoonInvoices: collectionLane.filter((item) => item.agingLabel === 'Due Soon').length,
    invoiceDrafts: invoices.filter((invoice) => invoice.status === 'draft').length,
    followUpDue: followUps.filter(
      (entry) => entry.status !== 'resolved' && entry.nextActionDate <= WEEK_END,
    ).length,
    escalatedAccounts: followUps.filter((entry) => entry.status === 'escalated').length,
    packetReady: followUps.filter((entry) => entry.packetReady).length,
    currentBalance: collectionLane
      .filter((item) => item.agingLabel === 'Current')
      .reduce((total, item) => total + item.remainingBalance, 0),
    dueSoonBalance: collectionLane
      .filter((item) => item.agingLabel === 'Due Soon')
      .reduce((total, item) => total + item.remainingBalance, 0),
    overdueBalance: collectionLane
      .filter((item) => item.agingLabel === 'Overdue')
      .reduce((total, item) => total + item.remainingBalance, 0),
    waitingClientAccounts: followUps.filter((entry) => entry.status === 'waiting-client')
      .length,
    packetPending: followUps.filter((entry) => !entry.packetReady).length,
  }
}

export function buildFinanceTransactionSummary(
  invoices: BuildInvoiceRecord[],
  payments: BuildPaymentRecord[],
  expenses: BuildExpenseRecord[],
  followUps: BuildCollectionFollowUpDraft[],
): FinanceOverviewView['transactionSummary'] {
  return {
    invoiceCount: invoices.length,
    invoiceOpenValue: invoices.reduce(
      (total, invoice) => total + getInvoiceRemaining(invoice),
      0,
    ),
    paymentCount: payments.length,
    paymentValue: payments.reduce((total, payment) => total + payment.amount, 0),
    expenseCount: expenses.length,
    expenseValue: expenses.reduce((total, expense) => total + expense.amount, 0),
    followUpCount: followUps.length,
    escalatedFollowUps: followUps.filter((followUp) => followUp.status === 'escalated').length,
  }
}

export function buildFinanceCostSummary(
  categoryBreakdown: FinanceOverviewView['categoryBreakdown'],
): FinanceOverviewView['costSummary'] {
  const getActual = (label: string) =>
    categoryBreakdown.find((category) => category.label === label)?.actual ?? 0

  return {
    laborActual: getActual('Labor'),
    materialActual: getActual('Materials'),
    subcontractorActual: getActual('Subcontractors'),
    permitsFeesActual: getActual('Permits / Fees'),
    allowanceActual: getActual('Allowances'),
    equipmentActual: getActual('Equipment Rental'),
    watchCategories: categoryBreakdown.filter((category) => category.status === 'watch')
      .length,
    overCategories: categoryBreakdown.filter((category) => category.status === 'over')
      .length,
  }
}

export function getInvoiceTone(
  invoice: BuildInvoiceRecord,
): FinanceTransactionFeedItem['tone'] {
  if (invoice.status === 'overdue') return 'danger'
  if (invoice.status === 'draft' || invoice.status === 'partially-paid') return 'warning'
  if (invoice.status === 'paid') return 'success'
  return 'info'
}

export function getPaymentTone(
  payment: BuildPaymentRecord,
): FinanceTransactionFeedItem['tone'] {
  if (payment.status === 'pending') return 'warning'
  return 'success'
}

export function getFollowUpTone(
  followUp: BuildCollectionFollowUpDraft,
): FinanceTransactionFeedItem['tone'] {
  if (followUp.status === 'escalated') return 'danger'
  if (followUp.status === 'waiting-client') return 'warning'
  if (followUp.status === 'resolved') return 'success'
  return 'info'
}

export function buildFinanceTransactionFeed(
  invoices: BuildInvoiceRecord[],
  payments: BuildPaymentRecord[],
  expenses: BuildExpenseRecord[],
  followUps: BuildCollectionFollowUpDraft[],
): FinanceOverviewView['transactionFeed'] {
  const invoiceRows: FinanceOverviewView['transactionFeed'] = invoices.map((invoice) => ({
    id: `invoice-${invoice.id}`,
    date: invoice.issueDate,
    kind: 'invoice',
    title: invoice.title,
    detail: `${invoice.invoiceNumber} · ${invoice.clientName} · ${invoice.source}`,
    statusLabel: invoice.status,
    tone: getInvoiceTone(invoice),
    amount: getInvoiceRemaining(invoice),
    projectId: invoice.projectId,
    projectName: invoice.projectName,
    clientName: invoice.clientName,
  }))

  const paymentRows: FinanceOverviewView['transactionFeed'] = payments.map((payment) => ({
    id: `payment-${payment.id}`,
    date: payment.receivedDate,
    kind: 'payment',
    title: `${payment.method} payment recorded`,
    detail: `${payment.reference} · ${payment.clientName}`,
    statusLabel: payment.status,
    tone: getPaymentTone(payment),
    amount: payment.amount,
    projectId: payment.projectId,
    projectName: payment.projectName,
    clientName: payment.clientName,
  }))

  const expenseRows: FinanceOverviewView['transactionFeed'] = expenses.map((expense) => ({
    id: `expense-${expense.id}`,
    date: expense.incurredDate,
    kind: 'expense',
    title: expense.category,
    detail: `${expense.vendorOrPayee} · ${expense.source}`,
    statusLabel: expense.status,
    tone: getExpenseTone(expense.costType),
    amount: expense.amount,
    projectId: expense.projectId,
    projectName: expense.projectName,
    clientName: expense.clientName,
  }))

  const followUpRows: FinanceOverviewView['transactionFeed'] = followUps.map((followUp) => ({
    id: `follow-up-${followUp.id}`,
    date: followUp.lastTouchDate,
    kind: 'follow-up',
    title: `${followUp.channel} follow-up`,
    detail: `${followUp.clientName} · ${followUp.note}`,
    statusLabel: followUp.status,
    tone: getFollowUpTone(followUp),
    projectId: followUp.projectId,
    projectName: followUp.projectName,
    clientName: followUp.clientName,
  }))

  return [...invoiceRows, ...paymentRows, ...expenseRows, ...followUpRows]
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 28)
}

export function buildFinanceProjectNextActions(
  snapshot: FinanceOverviewView['projectSnapshots'][number],
  pendingInvoiceValue: number,
  followUpsDue: number,
  escalatedAccounts: number,
  exportWatchCount: number,
  topCategories: FinanceProjectDrilldownView['topCategories'],
): FinanceProjectDrilldownView['nextActions'] {
  const actions: FinanceProjectDrilldownView['nextActions'] = []

  if (pendingInvoiceValue > 0 || snapshot.invoiceStatus === 'needs-billing') {
    actions.push({
      id: `${snapshot.projectId}-billing`,
      title: 'Release staged billing backup',
      detail: `${formatCurrency(pendingInvoiceValue)} is still sitting in draft invoice posture for this job.`,
      status: 'watch',
    })
  }

  if (followUpsDue > 0 || escalatedAccounts > 0 || snapshot.invoiceStatus === 'watch') {
    actions.push({
      id: `${snapshot.projectId}-collections`,
      title: 'Resolve collections follow-up',
      detail:
        escalatedAccounts > 0
          ? `${escalatedAccounts} escalated owner follow-up${escalatedAccounts === 1 ? '' : 's'} need a tighter billing response.`
          : `${followUpsDue} scheduled follow-up${followUpsDue === 1 ? '' : 's'} still need attention.`,
      status: escalatedAccounts > 0 ? 'blocked' : 'watch',
    })
  }

  if (topCategories.some((category) => category.status !== 'healthy')) {
    actions.push({
      id: `${snapshot.projectId}-cost-watch`,
      title: 'Review cost variance',
      detail: `${topCategories.filter((category) => category.status !== 'healthy').length} category watch item${topCategories.filter((category) => category.status !== 'healthy').length === 1 ? '' : 's'} are shaping gross profit.`,
      status: 'watch',
    })
  }

  if (exportWatchCount > 0) {
    actions.push({
      id: `${snapshot.projectId}-report-watch`,
      title: 'Finish packet backup',
      detail: `${exportWatchCount} report pack${exportWatchCount === 1 ? '' : 's'} still need print, export, or audit backup before a future release path exists.`,
      status: 'blocked',
    })
  }

  if (!actions.length) {
    actions.push({
      id: `${snapshot.projectId}-stable`,
      title: 'Financial posture is stable',
      detail: 'Billing, cost watch, and reporting posture are currently lined up in the local finance model.',
      status: 'ready',
    })
  }

  return actions.slice(0, 4)
}

export function buildFinanceProjectDrilldowns(
  financeRows: BuildFinanceAggregate[],
  projectSnapshots: FinanceOverviewView['projectSnapshots'],
  invoices: BuildInvoiceRecord[],
  payments: BuildPaymentRecord[],
  expenses: BuildExpenseRecord[],
  followUps: BuildCollectionFollowUpDraft[],
  reportPacks: BuildFinanceReportDraft[],
  transactionFeed: FinanceOverviewView['transactionFeed'],
  documents: BuildDocumentAggregate[],
  changeOrders: BuildChangeOrderAggregate[],
): FinanceOverviewView['projectDrilldowns'] {
  const financeMap = new Map(financeRows.map((entry) => [entry.projectId, entry]))

  return projectSnapshots.map((snapshot) => {
    const finance = financeMap.get(snapshot.projectId)
    const financeSnapshot =
      finance?.snapshot ??
      {
        projectBudget: snapshot.projectBudget,
        budgetTarget: snapshot.projectBudget,
        contractValue: snapshot.contractValue,
        approvedChangeOrderValue: snapshot.approvedChangeOrders,
        pendingChangeOrderValue: 0,
        billedToDate: snapshot.invoiced,
        receivedToDate: snapshot.received,
        outstandingReceivables: snapshot.openBalance,
        estimatedCost: snapshot.projectBudget,
        actualCost: snapshot.actualCost,
        committedCost: snapshot.committedCost,
        remainingBudget: Math.max(snapshot.projectBudget - snapshot.actualCost, 0),
        totalInvested: snapshot.actualCost,
        projectedGrossProfit: snapshot.projectedGrossProfit,
        categories: [],
      }
    const projectInvoices = invoices.filter((invoice) => invoice.projectId === snapshot.projectId)
    const projectPayments = payments.filter((payment) => payment.projectId === snapshot.projectId)
    const projectExpenses = expenses.filter((expense) => expense.projectId === snapshot.projectId)
    const projectFollowUps = followUps.filter((followUp) => followUp.projectId === snapshot.projectId)
    const projectReports = reportPacks.filter((report) =>
      report.linkedProjectIds.includes(snapshot.projectId),
    )
    const projectDocuments = documents.filter(
      (document) => document.projectId === snapshot.projectId,
    )
    const projectChangeOrders = changeOrders.filter(
      (changeOrder) => changeOrder.projectId === snapshot.projectId,
    )
    const costBreakdown =
      finance?.snapshot.categories
        .map((category) => ({
          label: category.label,
          estimated: category.estimated,
          committed: category.committed,
          actual: category.actual,
          variance: category.estimated - category.actual,
          status:
            category.estimated - category.actual < 0
              ? ('over' as const)
              : category.estimated - category.actual <= category.estimated * 0.1
                ? ('watch' as const)
                : ('healthy' as const),
        }))
        .sort((left, right) => right.actual - left.actual) ?? []
    const topCategories = costBreakdown.slice(0, 4)
    const pendingInvoiceValue = projectInvoices
      .filter((invoice) => invoice.status === 'draft')
      .reduce((total, invoice) => total + invoice.amount, 0)
    const overdueReceivables = projectInvoices
      .filter((invoice) => getInvoiceAgingLabel(invoice) === 'Overdue')
      .reduce((total, invoice) => total + getInvoiceRemaining(invoice), 0)
    const followUpsDue = projectFollowUps.filter(
      (followUp) => followUp.status !== 'resolved' && followUp.nextActionDate <= WEEK_END,
    ).length
    const escalatedAccounts = projectFollowUps.filter(
      (followUp) => followUp.status === 'escalated',
    ).length
    const exportWatchCount = projectReports.filter(
      (report) => !report.exportReady || !report.printReady || report.status === 'locked',
    ).length
    const latestInvoiceDate = [...projectInvoices]
      .sort((left, right) => right.issueDate.localeCompare(left.issueDate))[0]?.issueDate
    const latestPaymentDate = [...projectPayments]
      .sort((left, right) => right.receivedDate.localeCompare(left.receivedDate))[0]
      ?.receivedDate
    const latestExpenseDate = [...projectExpenses]
      .sort((left, right) => right.incurredDate.localeCompare(left.incurredDate))[0]
      ?.incurredDate
    const latestDocumentTitle = [...projectDocuments]
      .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))[0]?.name
    const latestChangeOrderTitle = projectChangeOrders[0]?.title
    const pendingChangeOrderValue = projectChangeOrders
      .filter((changeOrder) => changeOrder.approvalStatus !== 'Approved')
      .reduce(
        (total, changeOrder) =>
          total + (changeOrder.addedCost - changeOrder.creditAmount),
        0,
      )

    return {
      projectId: snapshot.projectId,
      projectName: snapshot.projectName,
      clientId: finance?.clientId ?? '',
      clientName: snapshot.clientName,
      projectType: snapshot.projectType,
      projectTypeDetail: snapshot.projectTypeDetail,
      financialMode: snapshot.financialMode,
      status: snapshot.status,
      currentPhase: snapshot.currentPhase,
      invoiceStatus: snapshot.invoiceStatus,
      contractValue: snapshot.contractValue,
      approvedChangeOrders: snapshot.approvedChangeOrders,
      projectBudget: snapshot.projectBudget,
      actualCost: snapshot.actualCost,
      committedCost: snapshot.committedCost,
      acquisitionTotal: getProjectAcquisitionTotal(financeSnapshot),
      carryingCostBudget: getProjectCarryingCostBudget(financeSnapshot),
      carryingCostActual: getProjectCarryingCostActual(financeSnapshot),
      saleTarget: getProjectDispositionTarget(financeSnapshot),
      dispositionCost: getProjectDispositionCosts(financeSnapshot),
      projectedNetOutcome: getProjectOutcomeValue(financeSnapshot),
      actualNetOutcome: getProjectActualOutcomeValue(financeSnapshot),
      projectedGrossProfit: snapshot.projectedGrossProfit,
      openReceivables: snapshot.openBalance,
      overdueReceivables,
      pendingInvoiceValue,
      followUpsDue,
      escalatedAccounts,
      reportPackCount: projectReports.length,
      exportWatchCount,
      invoiceCount: projectInvoices.length,
      paymentCount: projectPayments.length,
      expenseCount: projectExpenses.length,
      documentCount: projectDocuments.length,
      financeDocumentCount: projectDocuments.filter((document) => document.isFinanceSensitive)
        .length,
      changeOrderCount: projectChangeOrders.length,
      pendingChangeOrderValue,
      latestInvoiceDate,
      latestPaymentDate,
      latestExpenseDate,
      latestDocumentTitle,
      latestChangeOrderTitle,
      linkedReportTitles: projectReports.map((report) => report.title),
      costBreakdown,
      topCategories,
      recentTransactions: transactionFeed
        .filter((item) => item.projectId === snapshot.projectId)
        .slice(0, 6),
      nextActions: buildFinanceProjectNextActions(
        snapshot,
        pendingInvoiceValue,
        followUpsDue,
        escalatedAccounts,
        exportWatchCount,
        topCategories,
      ),
    }
  })
}

export function buildFinanceSignals(
  events: BuildActivityEventRecord[],
): FinanceOverviewView['financeSignals'] {
  return events
    .filter((event) => event.category === 'finance' || event.moduleKey === 'finance')
    .sort((left, right) => right.eventDate.localeCompare(left.eventDate))
    .slice(0, 6)
}

export function getReportHistoryMode(
  detail: string,
): FinanceOverviewView['reportHistory'][number]['mode'] {
  const normalized = detail.toLowerCase()

  if (normalized.includes('export')) {
    return 'export'
  }

  if (normalized.includes('audit')) {
    return 'audit'
  }

  if (
    normalized.includes('print') ||
    normalized.includes('packet') ||
    normalized.includes('pack')
  ) {
    return 'print'
  }

  return 'review'
}

export function getReportHistoryStatusFromEvent(
  event: BuildActivityEventRecord,
): FinanceOverviewView['reportHistory'][number]['status'] {
  const normalized = `${event.summary} ${event.detail}`.toLowerCase()

  if (normalized.includes('blocked') || normalized.includes('locked')) {
    return 'blocked'
  }

  if (event.severity === 'warning' || event.severity === 'danger') {
    return 'watch'
  }

  if (
    normalized.includes('ready') ||
    normalized.includes('prepared') ||
    normalized.includes('reviewed') ||
    normalized.includes('staged')
  ) {
    return 'ready'
  }

  return 'completed'
}

export function getReportTitleMatch(
  targetLabel: string,
  reportPacks: BuildFinanceReportDraft[],
) {
  const normalizedTarget = targetLabel.toLowerCase()

  return reportPacks.find((report) => {
    const normalizedTitle = report.title.toLowerCase()

    return (
      normalizedTarget.includes(normalizedTitle) ||
      normalizedTitle.includes(normalizedTarget)
    )
  })?.title
}

export function buildFinanceReportHistory(
  reportPacks: BuildFinanceReportDraft[],
  events: BuildActivityEventRecord[],
): FinanceOverviewView['reportHistory'] {
  const eventRows = events
    .filter((event) => event.category === 'finance' || event.moduleKey === 'finance')
    .filter((event) => {
      const normalized = `${event.summary} ${event.detail} ${event.targetLabel}`.toLowerCase()

      return (
        normalized.includes('report') ||
        normalized.includes('packet') ||
        normalized.includes('pack') ||
        normalized.includes('export') ||
        normalized.includes('print') ||
        normalized.includes('audit') ||
        normalized.includes('collections') ||
        normalized.includes('billing')
      )
    })
    .map((event) => ({
      id: event.id,
      date: event.eventDate,
      title: event.summary,
      detail: event.detail,
      actorName: event.actorName,
      mode: getReportHistoryMode(
        `${event.summary} ${event.detail} ${event.targetLabel}`,
      ),
      status: getReportHistoryStatusFromEvent(event),
      reportTitle: getReportTitleMatch(event.targetLabel, reportPacks),
    }))

  const packRows = reportPacks.map((report) => ({
    id: `report-pack-${report.id}`,
    date: report.updatedAt,
    title: `${report.title} posture updated`,
    detail:
      report.status === 'locked'
        ? 'This pack remains locked until a Build-only export pipeline and permission-backed audit retention exist.'
        : report.exportReady
          ? 'The pack is export-ready in the local model and waiting for a future Build-only export route.'
          : report.printReady
            ? 'The pack is print-ready locally, but export execution is still blocked.'
            : 'The pack structure exists locally, but it still needs more backup before release.',
    actorName: 'Local finance model',
    mode:
      report.exportReady ? ('export' as const) : report.printReady ? ('print' as const) : report.auditReady ? ('audit' as const) : ('review' as const),
    status:
      report.status === 'locked'
        ? ('blocked' as const)
        : report.status === 'draft'
          ? ('watch' as const)
          : ('ready' as const),
    reportTitle: report.title,
  }))

  return [...eventRows, ...packRows]
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 8)
}

export function buildFinanceReportSummary(
  reportPacks: BuildFinanceReportDraft[],
  reportHistory: FinanceOverviewView['reportHistory'],
): FinanceOverviewView['reportSummary'] {
  return {
    reportPacks: reportPacks.length,
    printReady: reportPacks.filter((report) => report.printReady).length,
    exportReady: reportPacks.filter((report) => report.exportReady).length,
    auditReady: reportPacks.filter((report) => report.auditReady).length,
    blockedExports: reportPacks.filter(
      (report) => !report.exportReady || report.status === 'locked',
    ).length,
    recentRuns: reportHistory.filter((entry) => entry.date >= WEEK_START).length,
  }
}

export function buildFinanceReportInvestigations(
  reportPacks: BuildFinanceReportDraft[],
  reportHistory: FinanceOverviewView['reportHistory'],
): FinanceOverviewView['reportInvestigations'] {
  const packRows: FinanceOverviewView['reportInvestigations'] = reportPacks.map((report) => ({
    id: `investigation-${report.id}`,
    title: report.title,
    detail:
      report.status === 'locked'
        ? 'This packet is still blocked behind a future Build-only export and audit pipeline.'
        : report.exportReady && report.printReady && report.auditReady
          ? 'Packet posture is fully lined up in the local model and waiting on a future execution path.'
          : 'Packet structure exists locally, but supporting print, export, or audit posture still needs follow-through.',
    ownerLabel:
      report.audience === 'finance'
        ? 'Finance lead'
        : report.audience === 'owner'
          ? 'Owner packet'
          : report.audience === 'executive'
            ? 'Executive review'
            : 'Project team',
    updatedAt: report.updatedAt,
    projectScope: report.linkedProjectIds.length,
    mode: report.exportReady
      ? 'export'
      : report.printReady
        ? 'print'
        : report.auditReady
          ? 'audit'
          : 'review',
    status:
      report.status === 'locked'
        ? 'blocked'
        : report.exportReady && report.printReady && report.auditReady
          ? 'ready'
          : 'watch',
  }))

  const historyRows: FinanceOverviewView['reportInvestigations'] = reportHistory
    .filter((entry) => entry.status !== 'completed')
    .map((entry) => ({
      id: `history-${entry.id}`,
      title: entry.title,
      detail: entry.detail,
      ownerLabel: entry.actorName,
      updatedAt: entry.date,
      projectScope: reportPacks.find((report) => report.title === entry.reportTitle)
        ?.linkedProjectIds.length ?? 0,
      mode: entry.mode,
      status: entry.status === 'completed' ? 'ready' : entry.status,
    }))

  return [...packRows, ...historyRows]
    .sort((left, right) => {
      const statusWeight = {
        blocked: 3,
        watch: 2,
        ready: 1,
      }

      if (statusWeight[left.status] !== statusWeight[right.status]) {
        return statusWeight[right.status] - statusWeight[left.status]
      }

      return right.updatedAt.localeCompare(left.updatedAt)
    })
    .slice(0, 8)
}

export function buildFinancePresetLanes(
  defaults: WorkspaceDefaultsRecord,
  collectionSummary: FinanceOverviewView['collectionSummary'],
  reportSummary: FinanceOverviewView['reportSummary'],
  categoryBreakdown: FinanceOverviewView['categoryBreakdown'],
  collectionLane: FinanceOverviewView['collectionLane'],
  reportPacks: FinanceOverviewView['reportPacks'],
): FinanceOverviewView['presetLanes'] {
  const drawWatchCount = reportSummary.blockedExports
  const collectionsWatchCount =
    collectionSummary.followUpDue + collectionSummary.escalatedAccounts
  const profitWatchCount = categoryBreakdown.filter(
    (category) => category.status !== 'healthy',
  ).length
  const drawPreviewItems = buildPresetPreviewItems(
    reportPacks
      .filter(
        (report) => report.status === 'locked' || !report.printReady || !report.exportReady,
      )
      .map((report) => report.title),
  )
  const collectionsPreviewItems = buildPresetPreviewItems(
    collectionLane
      .filter(
        (item) =>
          item.agingLabel !== 'Current' ||
          item.followUp?.status === 'escalated' ||
          item.followUp?.status === 'waiting-client',
      )
      .map(
        (item) =>
          `${item.invoice.projectName} · ${item.invoice.invoiceNumber} · ${item.agingLabel}`,
      ),
  )
  const profitPreviewItems = buildPresetPreviewItems(
    categoryBreakdown
      .filter((category) => category.status !== 'healthy')
      .map(
        (category) =>
          `${category.label} · ${formatCurrency(Math.abs(category.variance))} variance`,
      ),
  )

  return [
    {
      id: 'draw-summary',
      title: 'Draw / billing summary preset',
      detail:
        'Keeps report-pack sections and owner-billing posture aligned with the future print and export pipeline.',
      metricLabel: 'Blocked report / export handoffs',
      metricValue: drawWatchCount,
      status: buildPresetCoverageStatus(
        defaults.financePresetKeys,
        'draw-summary',
        drawWatchCount,
      ),
      previewItems: drawPreviewItems,
      route: '/settings?editor=finance-preset',
    },
    {
      id: 'collections-follow-up',
      title: 'Collections follow-up preset',
      detail:
        'Standardizes next-touch posture, escalation language, and packet-ready follow-up flow without pushing live reminders yet.',
      metricLabel: 'Follow-ups or escalations',
      metricValue: collectionsWatchCount,
      status: buildPresetCoverageStatus(
        defaults.financePresetKeys,
        'collections-follow-up',
        collectionsWatchCount,
      ),
      previewItems: collectionsPreviewItems,
      route: '/settings?editor=finance-preset',
    },
    {
      id: 'profit-watch',
      title: 'Profit-watch preset',
      detail:
        'Flags labor, material, subcontractor, and allowance categories that need tighter margin watch before the backend exists.',
      metricLabel: 'Watch cost categories',
      metricValue: profitWatchCount,
      status: buildPresetCoverageStatus(
        defaults.financePresetKeys,
        'profit-watch',
        profitWatchCount,
      ),
      previewItems: profitPreviewItems,
      route: '/settings?editor=finance-preset',
    },
  ]
}
