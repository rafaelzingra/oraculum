import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/Visual'
import { navigateHash, shoppingRoute } from '../shoppingRoute'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { ThemeToggle } from '../components/ThemeToggle'
import { OraculumLogo } from '../components/OraculumLogo'
import { NotificationBell } from '../components/NotificationBell'
import { useI18n } from '../i18n/I18nContext'

type IconName = 'home' | 'dashboard' | 'family' | 'shopping' | 'pantry' | 'market' | 'insights' | 'calendar' | 'recipes' | 'notifications' | 'user' | 'menu' | 'chevron'

const iconPaths: Record<IconName, ReactNode> = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
  dashboard: <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>,
  family: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1z" /><path d="M16 5.2a3 3 0 0 1 0 5.6M17 14a5 5 0 0 1 4 5v1" /></>,
  shopping: <><path d="M3 4h2l2.2 11.5a2 2 0 0 0 2 1.5h8.6a2 2 0 0 0 1.9-1.4L22 8H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></>,
  pantry: <><path d="M4 8h16l-1 13H5L4 8Z" /><path d="m3 8 2-5h14l2 5M9 12v5m6-5v5" /></>,
  market: <><path d="M3 10V6l2-3h14l2 3v4M4 10v11h16V10M3 10h18" /><path d="M9 21v-6h6v6" /></>,
  insights: <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 6-7" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></>,
  recipes: <><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22zM4 4.5v15A2.5 2.5 0 0 1 6.5 17H20" /><path d="M8 6h8" /></>,
  notifications: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
}

function Icon({ name }: { name: IconName }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {iconPaths[name]}
    </svg>
  )
}

function Brand({ href, onNavigate }: { href?: string; onNavigate?: () => void }) {
  const { t } = useI18n()
  const content = <OraculumLogo />
  if (!href) return <div className="brand">{content}</div>
  return (
    <a className="brand" href={href} aria-label={t('nav.home_link')} onClick={(event) => {
      event.preventDefault()
      onNavigate?.()
    }}>{content}</a>
  )
}

export type ViewName = 'dashboard' | 'family' | 'shopping' | 'pantry' | 'markets' | 'insights' | 'recipes' | 'calendar'

/** Hash vazio ou desconhecido abre o dashboard; `#shopping-list` e suas seções (038) abrem Shopping; sem família a tela renderizada cai em "Family". */
export function viewFromHash(hash: string): ViewName {
  if (shoppingRoute(hash)) return 'shopping'
  switch (hash) {
    case '#family': return 'family'
    case '#pantry': return 'pantry'
    case '#markets': return 'markets'
    case '#insights': return 'insights'
    case '#recipes': return 'recipes'
    case '#calendar': return 'calendar'
    default: return 'dashboard'
  }
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <main className="public-layout" data-layout="public">
      <div className="public-content">
        <div className="public-header">
          <Brand />
          <LanguageSwitch />
        </div>
        {children}
      </div>
    </main>
  )
}

type ApplicationLayoutProps = {
  children: ReactNode
  email: string
  hasFamily: boolean
  onNavigate: (view: ViewName) => void
  onExpire: () => void
}

function ProfileMenu({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const { t } = useI18n()
  const ref = useRef<HTMLDetailsElement>(null)
  const initial = email.trim().charAt(0).toUpperCase()

  useEffect(() => {
    function close(focusSummary: boolean) {
      const details = ref.current
      if (!details?.open) return
      details.open = false
      if (focusSummary) details.querySelector('summary')?.focus()
    }
    function onPointerDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) close(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close(true)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return (
    <details className="profile-menu" ref={ref}>
      <summary aria-label={t('nav.account_options', { email })}>
        <span className="profile-avatar">{initial ? initial : <Icon name="user" />}</span>
        <Icon name="chevron" />
      </summary>
      <div className="profile-actions">
        <p className="profile-email">{email}</p>
        <Button type="button" variant="secondary" onClick={() => {
          if (ref.current) ref.current.open = false
          onSignOut()
        }}>{t('nav.sign_out')}</Button>
      </div>
    </details>
  )
}

export function ApplicationLayout({ children, email, hasFamily, onNavigate, onExpire }: ApplicationLayoutProps) {
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<ViewName>(() => viewFromHash(window.location.hash))
  const currentSection = activeSection === 'dashboard' && !hasFamily ? 'family' : activeSection

  useEffect(() => {
    function updateActiveSection() {
      setActiveSection(viewFromHash(window.location.hash))
    }

    window.addEventListener('hashchange', updateActiveSection)
    return () => window.removeEventListener('hashchange', updateActiveSection)
  }, [])

  function navigateToView(view: ViewName, hash: string) {
    navigateHash(hash)
    window.scrollTo(0, 0)
    setActiveSection(view)
    onNavigate(view)
    setMenuOpen(false)
  }

  const homeView: ViewName = hasFamily ? 'dashboard' : 'family'
  const homeHash = `#${homeView}`
  function goHome() {
    navigateToView(homeView, homeHash)
  }

  function closeOnEscape(event: React.KeyboardEvent) {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false)
      document.getElementById('navigation-toggle')?.focus()
    }
  }

  return (
    <div className="application-layout" onKeyDown={closeOnEscape}>
      <aside className={`sidebar${menuOpen ? ' sidebar--open' : ''}`} id="application-navigation">
        <Brand href={homeHash} onNavigate={goHome} />
        <nav aria-label={t('nav.main')}>
          {hasFamily ? <a href="#dashboard" aria-current={currentSection === 'dashboard' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('dashboard', '#dashboard')
          }}><Icon name="dashboard" />{t('nav.dashboard')}</a> : <span className="navigation-unavailable" aria-disabled="true"><Icon name="dashboard" />{t('nav.dashboard')}</span>}
          <a href="#family" aria-current={currentSection === 'family' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('family', '#family')
          }}><Icon name="family" />{t('nav.family')}</a>
          {hasFamily && <a href="#shopping-list" aria-current={currentSection === 'shopping' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('shopping', '#shopping-list')
          }}><Icon name="shopping" />{t('nav.shopping')}</a>}
          {hasFamily && <a href="#pantry" aria-current={currentSection === 'pantry' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('pantry', '#pantry')
          }}><Icon name="pantry" />{t('nav.pantry')}</a>}
          {hasFamily && <a href="#markets" aria-current={currentSection === 'markets' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('markets', '#markets')
          }}><Icon name="market" />{t('nav.markets')}</a>}
          {hasFamily ? <a href="#insights" aria-current={currentSection === 'insights' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('insights', '#insights')
          }}><Icon name="insights" />{t('nav.insights')}</a> : <span className="navigation-unavailable" aria-disabled="true"><Icon name="insights" />{t('nav.insights')}</span>}
          {hasFamily ? <a href="#calendar" aria-current={currentSection === 'calendar' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('calendar', '#calendar')
          }}><Icon name="calendar" />{t('nav.calendar')}</a> : <span className="navigation-unavailable" aria-disabled="true"><Icon name="calendar" />{t('nav.calendar')}</span>}
          {hasFamily ? <a href="#recipes" aria-current={currentSection === 'recipes' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('recipes', '#recipes')
          }}><Icon name="recipes" />{t('nav.recipes')}</a> : <span className="navigation-unavailable" aria-disabled="true"><Icon name="recipes" />{t('nav.recipes')}</span>}
        </nav>
      </aside>
      <div className="application-body">
        <header className="topbar">
          <Button
            id="navigation-toggle"
            className="menu-toggle"
            type="button"
            variant="secondary"
            aria-label={t('nav.menu_label')}
            aria-controls="application-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          ><Icon name="menu" /><span>{t('nav.menu')}</span></Button>
          <div className="topbar-brand"><Brand href={homeHash} onNavigate={goHome} /></div>
          <div className="topbar-actions">
            <LanguageSwitch />
            <ThemeToggle />
            <NotificationBell icon={<Icon name="notifications" />} hasFamily={hasFamily}
              onOpenTarget={(hash) => navigateToView(viewFromHash(hash), hash)} />
            <ProfileMenu email={email} onSignOut={onExpire} />
          </div>
        </header>
        <main className="application-content" data-layout="application">{children}</main>
      </div>
    </div>
  )
}
