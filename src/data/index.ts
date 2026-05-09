import { activityFeed } from './activity'
import { clients } from './clients'
import { cedarFlipProject } from './projectCedar'
import { mapleStreetProject } from './projectMaple'
import { oakAvenueProject } from './projectOak'
import { quickActions } from './quickActions'
import { vendors } from './vendors'
import type { ProjectRecord, Tone } from './types'
import { sortByDateAsc, sortByDateDesc } from '../utils/format'

export * from './types'
export { activityFeed, clients, quickActions, vendors }

export const projects: ProjectRecord[] = [
  mapleStreetProject,
  oakAvenueProject,
  cedarFlipProject,
]

const vendorLookup = Object.fromEntries(vendors.map((vendor) => [vendor.id, vendor]))

export function getProjectById(id?: string) {
  return projects.find((project) => project.id === id) ?? projects[0]
}

export function getClientById(id?: string) {
  return clients.find((client) => client.id === id) ?? clients[0]
}

export function getProjectVendors(project: ProjectRecord) {
  return project.assignedVendorIds
    .map((vendorId) => vendorLookup[vendorId])
    .filter(Boolean)
}

export function getOpenTasks(project?: ProjectRecord) {
  const source = project ? project.tasks : projects.flatMap((entry) => entry.tasks)
  return source.filter((task) => task.status !== 'Done')
}

export function getOverdueTasks() {
  return getOpenTasks()
    .filter((task) => task.dueDate <= '2026-03-17')
    .map((task) => {
      const project = projects.find((entry) =>
        entry.tasks.some((projectTask) => projectTask.id === task.id),
      )

      return {
        ...task,
        projectId: project?.id ?? '',
        projectName: project?.name ?? '',
      }
    })
}

export function getUpcomingInspections() {
  const inspections = projects.flatMap((project) =>
    project.permits.flatMap((permit) =>
      permit.inspections.map((inspection) => ({
        ...inspection,
        permitType: permit.permitType,
        projectId: project.id,
        projectName: project.name,
      })),
    ),
  )

  return sortByDateAsc(
    inspections.filter((inspection) => inspection.scheduledDate >= '2026-03-17'),
    (inspection) => inspection.scheduledDate,
  )
}

export function getPendingChangeOrders() {
  return projects.flatMap((project) =>
    project.changeOrders
      .filter((changeOrder) => changeOrder.approvalStatus !== 'Approved')
      .map((changeOrder) => ({
        ...changeOrder,
        projectId: project.id,
        projectName: project.name,
      })),
  )
}

export function getPendingPayments() {
  return projects
    .filter((project) => project.finance.outstandingReceivables > 0)
    .map((project) => ({
      projectId: project.id,
      projectName: project.name,
      outstandingReceivables: project.finance.outstandingReceivables,
      billedToDate: project.finance.billedToDate,
      receivedToDate: project.finance.receivedToDate,
    }))
}

export function getMaterialDeliveries() {
  const deliveries = projects.flatMap((project) =>
    project.schedule
      .filter((item) => item.type === 'Delivery')
      .map((item) => ({ ...item, projectId: project.id, projectName: project.name })),
  )

  return sortByDateAsc(deliveries, (delivery) => delivery.date)
}

export function getRecentLogs() {
  const logs = projects.flatMap((project) =>
    project.logs.map((log) => ({
      ...log,
      projectId: project.id,
      projectName: project.name,
    })),
  )

  return sortByDateDesc(logs, (log) => log.date)
}

export function getProjectsAtRisk() {
  return projects.filter((project) => project.health !== 'Healthy')
}

export function getPunchItemsDue() {
  const items = projects.flatMap((project) =>
    project.punchItems
      .filter((item) => item.status !== 'Closed')
      .map((item) => ({
        ...item,
        projectId: project.id,
        projectName: project.name,
      })),
  )

  return sortByDateAsc(items, (item) => item.dueDate)
}

export function getGlobalDocuments() {
  const documents = projects.flatMap((project) =>
    project.documents.map((document) => ({
      ...document,
      projectId: project.id,
      projectName: project.name,
    })),
  )

  return sortByDateDesc(documents, (document) => document.uploadedOn)
}

export function getScheduleItems() {
  const scheduleItems = projects.flatMap((project) =>
    project.schedule.map((item) => ({
      ...item,
      projectId: project.id,
      projectName: project.name,
    })),
  )

  return sortByDateAsc(scheduleItems, (item) => item.date)
}

export function getFinanceSummary() {
  return projects.reduce(
    (summary, project) => ({
      contractValue: summary.contractValue + project.finance.contractValue,
      approvedChangeOrderValue:
        summary.approvedChangeOrderValue + project.finance.approvedChangeOrderValue,
      pendingChangeOrderValue:
        summary.pendingChangeOrderValue + project.finance.pendingChangeOrderValue,
      billedToDate: summary.billedToDate + project.finance.billedToDate,
      receivedToDate: summary.receivedToDate + project.finance.receivedToDate,
      outstandingReceivables:
        summary.outstandingReceivables + project.finance.outstandingReceivables,
      estimatedCost: summary.estimatedCost + project.finance.estimatedCost,
      actualCost: summary.actualCost + project.finance.actualCost,
      committedCost: summary.committedCost + project.finance.committedCost,
      projectedGrossProfit:
        summary.projectedGrossProfit + project.finance.projectedGrossProfit,
    }),
    {
      contractValue: 0,
      approvedChangeOrderValue: 0,
      pendingChangeOrderValue: 0,
      billedToDate: 0,
      receivedToDate: 0,
      outstandingReceivables: 0,
      estimatedCost: 0,
      actualCost: 0,
      committedCost: 0,
      projectedGrossProfit: 0,
    },
  )
}

export function getBudgetWatchProjects() {
  return projects
    .filter((project) => project.budgetUsedPercent >= 65 || project.health !== 'Healthy')
    .map((project) => ({
      projectId: project.id,
      projectName: project.name,
      budgetUsedPercent: project.budgetUsedPercent,
      projectedGrossProfit: project.finance.projectedGrossProfit,
      committedCost: project.finance.committedCost,
      actualCost: project.finance.actualCost,
    }))
}

export const dashboardStats: Array<{
  label: string
  value: string
  detail: string
  tone: Tone
}> = [
  {
    label: 'Active Projects',
    value: projects.filter((project) => project.status === 'Active').length.toString(),
    detail: 'Live field work across renovation, addition, and flip scopes.',
    tone: 'info',
  },
  {
    label: 'Overdue Tasks',
    value: getOverdueTasks().length.toString(),
    detail: 'Items due now or earlier that still need attention.',
    tone: 'danger',
  },
  {
    label: 'Upcoming Inspections',
    value: getUpcomingInspections().length.toString(),
    detail: 'Scheduled or requested inspections tied to permits.',
    tone: 'warning',
  },
  {
    label: 'Open Change Orders',
    value: getPendingChangeOrders().length.toString(),
    detail: 'Pending approvals that can affect scope or margin.',
    tone: 'neutral',
  },
]
