import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageShell,
  PageStatePanel,
} from '../components/page/PageKit'

const SUGGESTED_ROUTES = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    detail: 'Your workspace command center with project health, attention items, and quick capture.',
    route: '/',
    tone: 'info' as const,
  },
  {
    id: 'projects',
    title: 'Projects',
    detail: 'Active project queue, workbench, and project detail workspace.',
    route: '/projects',
    tone: 'success' as const,
  },
  {
    id: 'estimates',
    title: 'Estimator',
    detail: 'Grouped scope builder with budget, proposal, and quote management.',
    route: '/estimates',
    tone: 'warning' as const,
  },
  {
    id: 'get-started',
    title: 'Get Started',
    detail: 'Step-by-step onboarding guide to set up your workspace.',
    route: '/get-started',
    tone: 'neutral' as const,
  },
]

export default function NotFound() {
  const location = useLocation()

  return (
    <PageShell>
      <PageStatePanel
        kind="no-results"
        eyebrow="404 — Page Not Found"
        title="This page doesn't exist in Build"
        detail={`The path "${location.pathname}" didn't match any route. It may have been moved, renamed, or you may have followed an old link.`}
        actions={
          <PageActionBar>
            <Link className="button" to="/">
              Go to Dashboard
            </Link>
            <Link className="button button-secondary" to="/projects">
              Open Projects
            </Link>
          </PageActionBar>
        }
      />

      <div style={{ maxWidth: 800, margin: '32px auto', padding: '0 20px' }}>
        <PageActionGrid>
          {SUGGESTED_ROUTES.map((route) => (
            <PageActionTile
              key={route.id}
              eyebrow="Quick Link"
              title={<strong>{route.title}</strong>}
              detail={route.detail}
              to={route.route}
              tone={route.tone}
            />
          ))}
        </PageActionGrid>
      </div>
    </PageShell>
  )
}
