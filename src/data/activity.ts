import type { ActivityItem } from './types'

export const activityFeed: ActivityItem[] = [
  {
    id: 'activity-1',
    projectId: 'maple-street-renovation',
    projectName: 'Maple Street Whole-Home Renovation',
    title: 'Daily log added',
    detail: 'Crew wrapped cabinet install prep and requested final electrical inspection.',
    date: '2026-03-16',
    tone: 'info',
  },
  {
    id: 'activity-2',
    projectId: 'oak-avenue-addition',
    projectName: 'Oak Avenue Rear Addition',
    title: 'Framing inspection requested',
    detail: 'Inspection packet uploaded with revised beam engineering.',
    date: '2026-03-17',
    tone: 'warning',
  },
  {
    id: 'activity-3',
    projectId: 'cedar-flip-refresh',
    projectName: 'Cedar Flip Refresh',
    title: 'Closeout docs updated',
    detail: 'Broker photo day and resale prep notes added to closeout package.',
    date: '2026-03-15',
    tone: 'success',
  },
  {
    id: 'activity-4',
    projectId: 'maple-street-renovation',
    projectName: 'Maple Street Whole-Home Renovation',
    title: 'Change order sent',
    detail: 'Backsplash field adjustment CO issued for client signature.',
    date: '2026-03-15',
    tone: 'warning',
  },
]
