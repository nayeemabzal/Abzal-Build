import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import ShellIcon from './shell/ShellIcon'

const CommandPalette = lazy(() => import('./CommandPalette'))
const GlobalSearch = lazy(() => import('./GlobalSearch'))
const KeyboardShortcuts = lazy(() => import('./KeyboardShortcuts'))
import Breadcrumb from './Breadcrumb'
import NotificationCenter from './NotificationCenter'
import {
  getShellContextAction,
  getShellPageMeta,
  getShellRailGroups,
  getShellSecondaryNavigation,
  getShellUtilityItems,
  getShellUtilityAction,
  isShellSecondaryNavItemActive,
} from '../config/shell'
import {
  BuildFieldModeProvider,
  getBuildFieldModeLabel,
  useBuildFieldModeState,
} from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { useScrollToTop } from '../lib/hooks/useScrollToTop'
import { useTheme } from '../lib/hooks/useTheme'
import { useBuildDataProvider } from '../lib/providers/BuildDataContext'
import { ToastProvider } from '../lib/toast/ToastContext'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
  getBuildProviderWriteLabel,
} from '../lib/providers/providerPresentation'

function formatTradeLabel(trade?: string) {
  if (!trade) {
    return 'Contractor workspace'
  }

  return trade
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function formatRoleLabel(role?: string) {
  if (!role) {
    return 'Workspace User'
  }

  return role
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getInitials(value: string) {
  const parts = value
    .split(' ')
    .map((part) => part.trim())
    .filter(Boolean)

  if (!parts.length) {
    return 'AB'
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export default function Layout({ children }: { children: React.ReactNode }) {
  usePageTitle()
  useScrollToTop()
  const { theme, setTheme, isDark } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const provider = useBuildDataProvider()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const utilityMenuRef = React.useRef<HTMLDetailsElement | null>(null)
  const [railCollapsed, setRailCollapsed] = useState(() => {
    if (typeof window === 'undefined') {
      return false
    }

    return window.localStorage.getItem('abzal-build-shell-collapsed') === 'true'
  })

  const { value: shellView } = useBuildView(
    (runtimeProvider) => runtimeProvider.services.workspace.getWorkspaceShellView(),
    [],
  )

  const currentUser = useMemo(
    () =>
      shellView?.userAccounts.find((entry) => entry.status === 'active') ??
      shellView?.userAccounts[0] ??
      null,
    [shellView],
  )
  const includePlatformAdmin =
    currentUser?.accountType === 'owner-admin' || currentUser?.accountType === 'office-admin'
  const fieldModeState = useBuildFieldModeState(currentUser)
  const railGroups = getShellRailGroups(location.pathname, {
    includePlatformAdmin,
    fieldModeActive: fieldModeState.active,
  })
  const utilityItems = getShellUtilityItems(location.pathname)
  const secondaryNavigation = getShellSecondaryNavigation(location.pathname, {
    includePlatformAdmin,
    fieldModeActive: fieldModeState.active,
  })
  const pageMeta = getShellPageMeta(location.pathname)
  const contextAction = getShellContextAction(location.pathname)
  const utilityAction = getShellUtilityAction(location.pathname)
  const showSecondaryNavigation =
    secondaryNavigation.items.length > 1 ||
    secondaryNavigation.items.some(
      (item) => item.to.includes('?') || !item.exact || item.to !== location.pathname,
    )
  const workspaceName = shellView?.workspace.displayName ?? 'Abzal Build'
  const workspaceTradeLabel = formatTradeLabel(shellView?.workspace.trade)
  const workspaceIdentityDetail =
    currentUser?.email?.trim() || workspaceTradeLabel
  const userName = currentUser?.displayName ?? 'Local Preview'
  const userRoleLabel = formatRoleLabel(currentUser?.role)
  const userInitials = getInitials(userName)
  const providerLabel = getBuildProviderLabel(provider)
  const providerDetail = getBuildProviderDetail(provider)
  const providerWriteLabel = getBuildProviderWriteLabel(provider)
  const showRailLabels = !railCollapsed || mobileOpen

  useEffect(() => {
    setMobileOpen(false)
    setCommandPaletteOpen(false)
    setSearchOpen(false)
    setShortcutsOpen(false)
    if (utilityMenuRef.current?.open) {
      utilityMenuRef.current.open = false
    }
  }, [location.pathname, location.search])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem('abzal-build-shell-collapsed', railCollapsed ? 'true' : 'false')
  }, [railCollapsed])

  // Global Cmd+K / Ctrl+K shortcut for command palette
  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        setCommandPaletteOpen((prev) => !prev)
      }

      if ((event.metaKey || event.ctrlKey) && event.key === '/') {
        event.preventDefault()
        setSearchOpen((prev) => !prev)
      }

      if ((event.metaKey || event.ctrlKey) && event.key === '?') {
        event.preventDefault()
        setShortcutsOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  const rootClassName = `shell-root${railCollapsed ? ' shell-root-rail-collapsed' : ''}`
  const railClassName = mobileOpen ? 'shell-rail shell-rail-open' : 'shell-rail'

  return (
    <BuildFieldModeProvider value={fieldModeState}>
    <ToastProvider>
    <div className={rootClassName}>
      <button
        type="button"
        className={mobileOpen ? 'shell-overlay shell-overlay-open' : 'shell-overlay'}
        aria-label="Close navigation"
        onClick={() => setMobileOpen(false)}
      />

      <aside className={railClassName} aria-label="Global navigation">
        <div className="shell-rail-surface">
          <div className="shell-rail-header">
            <div className="shell-rail-heading">
              {showRailLabels ? <p className="shell-nav-group-label">Navigation</p> : null}
              {showRailLabels ? <strong>Abzal Build</strong> : null}
            </div>

            <div className="shell-rail-header-actions">
              <button
                type="button"
                className="shell-rail-toggle shell-rail-toggle-desktop"
                onClick={() => setRailCollapsed((current) => !current)}
                aria-label={railCollapsed ? 'Expand navigation rail' : 'Collapse navigation rail'}
              >
                <ShellIcon
                  icon={railCollapsed ? 'expand' : 'collapse'}
                  className="shell-rail-toggle-icon"
                />
              </button>

              <button
                type="button"
                className="shell-rail-toggle shell-rail-toggle-mobile"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
              >
                <ShellIcon icon="close" className="shell-rail-toggle-icon" />
              </button>
            </div>
          </div>

          <div className="shell-rail-scroll">
            {railGroups.map((group) => (
              <section
                className={`shell-rail-section shell-rail-section-${group.key}`}
                key={group.key}
              >
                {showRailLabels ? (
                  <p className="shell-rail-section-label">{group.label}</p>
                ) : null}

                <div className="shell-rail-list">
                  {group.items.map((item) => {
                    const baseClassName = [
                      'shell-rail-item',
                      item.active ? 'shell-rail-item-active' : '',
                      item.key === 'platform-admin' ? 'shell-rail-item-admin' : '',
                      item.kind === 'action' ? 'shell-rail-item-action' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')

                    if (item.kind === 'route' && item.to) {
                      return (
                        <NavLink
                          key={item.key}
                          to={item.to}
                          title={showRailLabels ? undefined : item.label}
                          aria-label={item.label}
                          className={baseClassName}
                          onClick={() => setMobileOpen(false)}
                        >
                          <span className="shell-rail-item-icon">
                            <ShellIcon icon={item.icon} className="shell-nav-icon" />
                          </span>

                          {showRailLabels ? (
                            <span className="shell-rail-item-copy">
                              <span className="shell-rail-item-title">{item.label}</span>
                            </span>
                          ) : null}
                        </NavLink>
                      )
                    }

                    return (
                      <button
                        key={item.key}
                        type="button"
                        title={showRailLabels ? undefined : item.label}
                        aria-label={item.label}
                        className={baseClassName}
                        onClick={() => {
                          setMobileOpen(false)
                          if (item.to) {
                            navigate(item.to)
                          }
                        }}
                      >
                        <span className="shell-rail-item-icon">
                          <ShellIcon icon={item.icon} className="shell-nav-icon" />
                        </span>

                        {showRailLabels ? (
                          <span className="shell-rail-item-copy">
                            <span className="shell-rail-item-title">{item.label}</span>
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}

            {utilityItems.length ? (
              <section className="shell-rail-section shell-rail-section-support">
                {showRailLabels ? <p className="shell-rail-section-label">Support</p> : null}

                <div className="shell-rail-list">
                  {utilityItems.map((item) => {
                    const baseClassName = [
                      'shell-rail-item',
                      item.active ? 'shell-rail-item-active' : '',
                      item.kind === 'action' ? 'shell-rail-item-action' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')

                    if (item.kind === 'route' && item.to) {
                      return (
                        <NavLink
                          key={item.key}
                          to={item.to}
                          title={showRailLabels ? undefined : item.label}
                          aria-label={item.label}
                          className={baseClassName}
                          onClick={() => setMobileOpen(false)}
                        >
                          <span className="shell-rail-item-icon">
                            <ShellIcon icon={item.icon} className="shell-nav-icon" />
                          </span>

                          {showRailLabels ? (
                            <span className="shell-rail-item-copy">
                              <span className="shell-rail-item-title">{item.label}</span>
                            </span>
                          ) : null}
                        </NavLink>
                      )
                    }

                    return (
                      <button
                        key={item.key}
                        type="button"
                        title={showRailLabels ? undefined : item.label}
                        aria-label={item.label}
                        className={baseClassName}
                        onClick={() => {
                          setMobileOpen(false)
                          if (item.to) {
                            navigate(item.to)
                          }
                        }}
                      >
                        <span className="shell-rail-item-icon">
                          <ShellIcon icon={item.icon} className="shell-nav-icon" />
                        </span>

                        {showRailLabels ? (
                          <span className="shell-rail-item-copy">
                            <span className="shell-rail-item-title">{item.label}</span>
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </aside>

      <div className="shell-main">
        <header className="shell-topbar">
          <div className="shell-topbar-surface">
            <div className="shell-topbar-brand-row">
              <button
                type="button"
                className="shell-mobile-toggle"
                onClick={() => setMobileOpen(true)}
                aria-expanded={mobileOpen}
                aria-label="Open navigation"
              >
                <ShellIcon icon="menu" className="shell-mobile-toggle-icon" />
              </button>

              <Link className="shell-brand" to="/">
                <span className="shell-brand-mark">AB</span>
                <div className="shell-brand-copy">
                  <p className="shell-brand-label">Powered by Abzal Innovation</p>
                  <strong>Abzal Build</strong>
                </div>
              </Link>
            </div>

            <div className="shell-topbar-actions">
              <button
                type="button"
                className="shell-topbar-search-trigger"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                title="Search (Ctrl+/)"
              >
                <ShellIcon icon="search" className="shell-topbar-search-icon" />
              </button>

              <NotificationCenter />

              <Link className="shell-topbar-workspace" to="/company-workspace">
                <span className="shell-topbar-workspace-label">Workspace</span>
                <strong>{workspaceName}</strong>
                <span className="shell-topbar-workspace-detail">{workspaceIdentityDetail}</span>
              </Link>

              <Link className="button shell-topbar-new" to="/preconstruction">
                <ShellIcon icon="plus" className="shell-topbar-new-icon" />
                <span>New Project</span>
              </Link>

              <details className="shell-utility-menu" ref={utilityMenuRef}>
                <summary className="shell-profile-chip shell-profile-trigger">
                  <span className="shell-profile-avatar">{userInitials}</span>
                  <span className="shell-profile-copy">
                    <strong>{userName}</strong>
                    <span>{userRoleLabel}</span>
                  </span>
                </summary>

                <div className="shell-utility-panel">
                  <div className="shell-utility-profile">
                    <span className="shell-profile-avatar">{userInitials}</span>
                    <div className="shell-profile-copy">
                      <strong>{userName}</strong>
                      <span>{userRoleLabel}</span>
                    </div>
                  </div>

                  <div className="shell-topbar-chip-row">
                    <span className="shell-status-chip shell-status-chip-light">{providerLabel}</span>
                    <span className="shell-status-chip shell-status-chip-light">
                      {providerWriteLabel}
                    </span>
                    <span
                      className={
                        fieldModeState.active
                          ? 'shell-status-chip shell-status-chip-light shell-status-chip-field-active'
                          : 'shell-status-chip shell-status-chip-light'
                      }
                    >
                      {getBuildFieldModeLabel(fieldModeState.preference)}
                    </span>
                  </div>

                  <p className="shell-utility-detail">{providerDetail}</p>

                  <div className="shell-field-mode-panel">
                    <p className="shell-nav-group-label">Field Mode</p>
                    <div className="shell-field-mode-toggle-group">
                      {(['auto', 'on', 'off'] as const).map((preference) => (
                        <button
                          key={preference}
                          type="button"
                          className={
                            fieldModeState.preference === preference
                              ? 'shell-field-mode-toggle shell-field-mode-toggle-active'
                              : 'shell-field-mode-toggle'
                          }
                          onClick={() => fieldModeState.setPreference(preference)}
                        >
                          {preference === 'auto'
                            ? 'Auto'
                            : preference === 'on'
                              ? 'On'
                              : 'Off'}
                        </button>
                      ))}
                    </div>
                    <p className="shell-utility-detail">
                      {fieldModeState.currentUserIsFieldUser
                        ? 'Following field-user account.'
                        : 'Auto follows account type.'}
                    </p>
                  </div>

                  <div className="shell-field-mode-panel">
                    <p className="shell-nav-group-label">Appearance</p>
                    <div className="shell-field-mode-toggle-group">
                      {(['system', 'light', 'dark'] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={
                            theme === option
                              ? 'shell-field-mode-toggle shell-field-mode-toggle-active'
                              : 'shell-field-mode-toggle'
                          }
                          onClick={() => setTheme(option)}
                        >
                          {option === 'system'
                            ? 'Auto'
                            : option === 'light'
                              ? 'Light'
                              : 'Dark'}
                        </button>
                      ))}
                    </div>
                    <p className="shell-utility-detail">
                      {theme === 'system'
                        ? `Following OS preference (${isDark ? 'dark' : 'light'}).`
                        : `${theme === 'dark' ? 'Dark' : 'Light'} mode active.`}
                    </p>
                  </div>

                  <div className="shell-utility-links">
                    <Link className="shell-utility-link" to="/settings">
                      Settings
                    </Link>
                    <Link className="shell-utility-link" to="/company-workspace">
                      Company Workspace
                    </Link>
                    <Link className="shell-utility-link" to="/learning-center">
                      Learning Center
                    </Link>
                    {includePlatformAdmin ? (
                      <Link className="shell-utility-link" to="/admin">
                        Platform Admin
                      </Link>
                    ) : null}
                    <button
                      className="shell-utility-link shell-utility-link-button"
                      type="button"
                      onClick={() => {
                        if (utilityMenuRef.current?.open) {
                          utilityMenuRef.current.open = false
                        }

                        navigate('/login')
                      }}
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </header>

        <div className="shell-main-inner">
          <Breadcrumb />
          <div className="shell-page-meta">
            <div className="shell-page-meta-copy">
              <p className="shell-page-meta-label">{pageMeta.eyebrow}</p>
              <div className="shell-page-meta-title-row">
                <strong>{pageMeta.label}</strong>
                <span className="shell-topbar-group">{pageMeta.group}</span>
              </div>
              <p className="shell-page-meta-detail">{pageMeta.detail}</p>
            </div>

            <div className="shell-page-meta-actions">
              {fieldModeState.active ? (
                <div className="shell-page-meta-status">
                  <span className="shell-status-chip shell-status-chip-light shell-status-chip-field-active">
                    Field compact mode
                  </span>
                </div>
              ) : null}

              <div className="page-action-bar page-action-bar-compact">
                <Link className="button button-secondary" to={contextAction.to}>
                  {contextAction.label}
                </Link>
                <Link className="button" to={utilityAction.to}>
                  {utilityAction.label}
                </Link>
              </div>
            </div>
          </div>

          {showSecondaryNavigation ? (
            <div className="shell-subnav-band" aria-label={`${secondaryNavigation.area.label} navigation`}>
              <div className="shell-subnav-copy">
                <p className="shell-nav-group-label">{secondaryNavigation.area.label}</p>
                <p className="shell-subnav-detail">{secondaryNavigation.area.detail}</p>
              </div>

              <div className="shell-subnav-strip">
                {secondaryNavigation.items.map((item) => (
                  <Link
                    key={`${secondaryNavigation.area.key}-${item.to}-${item.label}`}
                    className={
                      isShellSecondaryNavItemActive(location.pathname, location.search, item)
                        ? 'shell-subnav-link shell-subnav-link-active'
                        : 'shell-subnav-link'
                    }
                    to={item.to}
                  >
                    <span className="shell-subnav-link-title">{item.label}</span>
                    <span className="shell-subnav-link-detail">{item.detail}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <main className="shell-content">{children}</main>
        </div>
      </div>
    </div>
    <Suspense fallback={null}>
      <CommandPalette open={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
    </Suspense>
    <Suspense fallback={null}>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </Suspense>
    <Suspense fallback={null}>
      <KeyboardShortcuts open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </Suspense>
    </ToastProvider>
    </BuildFieldModeProvider>
  )
}
