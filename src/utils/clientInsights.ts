import type { ClientRecord, ProjectRecord } from '../data/types'
import { sortByDateAsc } from './format'

export interface ClientInsight {
  client: ClientRecord
  linkedProjects: ProjectRecord[]
  linkedProjectCount: number
  linkedJobsiteCount: number
  activeProjects: number
  atRiskProjects: number
  closeoutProjects: number
  outstandingBalance: number
  totalBilled: number
  totalReceived: number
  totalContractValue: number
  pendingApprovals: number
  documentCount: number
  repeatClient: boolean
  atRiskAccount: boolean
  primaryProject?: ProjectRecord
  nextMilestone?: ProjectRecord
}

export function buildClientInsights(
  clients: ClientRecord[],
  projects: ProjectRecord[],
): ClientInsight[] {
  return clients.map((client) => {
    const linkedProjects = projects.filter((project) => client.projectIds.includes(project.id))
    const linkedProjectCount = linkedProjects.length
    const linkedJobsiteCount = client.propertyList.length
    const activeProjects = linkedProjects.filter((project) => project.status === 'Active').length
    const atRiskProjects = linkedProjects.filter((project) => project.health !== 'Healthy').length
    const closeoutProjects = linkedProjects.filter(
      (project) => project.status === 'Closeout' || project.percentComplete >= 85,
    ).length
    const outstandingBalance = linkedProjects.reduce(
      (total, project) => total + project.finance.outstandingReceivables,
      0,
    )
    const totalBilled = linkedProjects.reduce(
      (total, project) => total + project.finance.billedToDate,
      0,
    )
    const totalReceived = linkedProjects.reduce(
      (total, project) => total + project.finance.receivedToDate,
      0,
    )
    const totalContractValue = linkedProjects.reduce(
      (total, project) =>
        total + project.finance.contractValue + project.finance.approvedChangeOrderValue,
      0,
    )
    const pendingApprovals =
      client.openApprovalCount +
      linkedProjects.reduce(
        (total, project) =>
          total +
          project.changeOrders.filter((changeOrder) => changeOrder.approvalStatus !== 'Approved')
            .length,
        0,
    )
    const documentCount = linkedProjects.reduce(
      (total, project) => total + project.documents.length,
      client.documents.length,
    )
    const sortedProjects = sortByDateAsc(linkedProjects, (project) => project.nextMilestoneDate)
    const primaryProject =
      linkedProjects.find((project) => project.status === 'Active') ?? sortedProjects[0]
    const nextMilestone = sortedProjects[0]
    const repeatClient =
      client.lifecycleStage === 'Repeat Client' ||
      client.type.includes('Repeat') ||
      client.projectIds.length > 1 ||
      client.propertyList.length > 1
    const atRiskAccount =
      client.status === 'Watch' ||
      pendingApprovals > 0 ||
      outstandingBalance > 0 ||
      atRiskProjects > 0

    return {
      client,
      linkedProjects,
      linkedProjectCount,
      linkedJobsiteCount,
      activeProjects,
      atRiskProjects,
      closeoutProjects,
      outstandingBalance,
      totalBilled,
      totalReceived,
      totalContractValue,
      pendingApprovals,
      documentCount,
      repeatClient,
      atRiskAccount,
      primaryProject,
      nextMilestone,
    }
  })
}
