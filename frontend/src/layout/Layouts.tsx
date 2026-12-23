import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/Visual'
import { navigateHash, shoppingRoute } from '../shoppingRoute'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { ThemeToggle } from '../components/ThemeToggle'
import { OraculumLogo } from '../components/OraculumLogo'
import { NotificationBell } from '../components/NotificationBell'
import { useI18n } from '../i18n/I18nContext'

type IconName = 'user' | 'menu'

const iconPaths: Record<IconName, ReactNode> = {
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
}

function Icon({ name }: { name: IconName }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {iconPaths[name]}
    </svg>
  )
}

const navEmojis = {
  dashboard: '🏠', family: '👨‍👩‍👧‍👦', shopping: '🛒', pantry: '🥫', market: '🏪', insights: '📊', calendar: '📅', recipes: '🍳', admin: '🛠️',
} as const

/** Emoji decorativo do destino: o texto ao lado continua sendo o nome acessível. */
function NavEmoji({ name }: { name: keyof typeof navEmojis }) {
  return <span className="nav-emoji" aria-hidden="true">{navEmojis[name]}</span>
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

export type ViewName = 'dashboard' | 'family' | 'shopping' | 'pantry' | 'markets' | 'insights' | 'recipes' | 'calendar' | 'admin'

/** Hash vazio ou desconhecido abre o dashboard; `#shopping-list` e suas seções (038) abrem Shopping; sem família a tela renderizada cai em "Family". */
export function viewFromHash(hash: string): ViewName {
  if (shoppingRoute(hash)) return 'shopping'
  // Feature 060: o que vem depois de "?" é o destino dentro da tela (`#calendar?day=...`).
  switch (hash.split('?')[0]) {
    case '#family': return 'family'
    case '#pantry': return 'pantry'
    case '#markets': return 'markets'
    case '#insights': return 'insights'
    case '#recipes': return 'recipes'
    case '#calendar': return 'calendar'
    case '#administracao': return 'admin'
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
  /** Feature 052: mostra o menu da administração (a autorização real é do backend). */
  isAdmin?: boolean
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

export function ApplicationLayout({ children, email, hasFamily, isAdmin = false, onNavigate, onExpire }: ApplicationLayoutProps) {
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

  const navigation = useRef<HTMLElement>(null)

  // Feature 061: a barra do celular rola; as bordas com mais itens esmaecem e o destino atual fica à vista.
  useEffect(() => {
    const nav = navigation.current
    if (!nav) return
    function update() {
      if (!nav) return
      nav.classList.toggle('nav--more-start', nav.scrollLeft > 1)
      nav.classList.toggle('nav--more-end', nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1)
    }
    update()
    nav.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      nav.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [hasFamily, isAdmin])

  useEffect(() => {
    if (!window.matchMedia('(max-width: 720px)').matches) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    navigation.current?.querySelector('a[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior })
  }, [currentSection, hasFamily, isAdmin])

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
        <nav ref={navigation} aria-label={t('nav.main')}>
          {hasFamily ? <a href="#dashboard" aria-current={currentSection === 'dashboard' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('dashboard', '#dashboard')
          }}><NavEmoji name="dashboard" />{t('nav.dashboard')}</a> : <span className="navigation-unavailable" aria-disabled="true"><NavEmoji name="dashboard" />{t('nav.dashboard')}</span>}
          <a href="#family" aria-current={currentSection === 'family' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('family', '#family')
          }}><NavEmoji name="family" />{t('nav.family')}</a>
          {hasFamily && <a href="#shopping-list" aria-current={currentSection === 'shopping' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('shopping', '#shopping-list')
          }}><NavEmoji name="shopping" />{t('nav.shopping')}</a>}
          {hasFamily && <a href="#pantry" aria-current={currentSection === 'pantry' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('pantry', '#pantry')
          }}><NavEmoji name="pantry" />{t('nav.pantry')}</a>}
          {hasFamily && <a href="#markets" aria-current={currentSection === 'markets' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('markets', '#markets')
          }}><NavEmoji name="market" />{t('nav.markets')}</a>}
          {hasFamily ? <a href="#insights" aria-current={currentSection === 'insights' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('insights', '#insights')
          }}><NavEmoji name="insights" />{t('nav.insights')}</a> : <span className="navigation-unavailable" aria-disabled="true"><NavEmoji name="insights" />{t('nav.insights')}</span>}
          {hasFamily ? <a href="#calendar" aria-current={currentSection === 'calendar' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('calendar', '#calendar')
          }}><NavEmoji name="calendar" />{t('nav.calendar')}</a> : <span className="navigation-unavailable" aria-disabled="true"><NavEmoji name="calendar" />{t('nav.calendar')}</span>}
          {hasFamily ? <a href="#recipes" aria-current={currentSection === 'recipes' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('recipes', '#recipes')
          }}><NavEmoji name="recipes" />{t('nav.recipes')}</a> : <span className="navigation-unavailable" aria-disabled="true"><NavEmoji name="recipes" />{t('nav.recipes')}</span>}
          {isAdmin && <a href="#administracao" aria-current={currentSection === 'admin' ? 'page' : undefined} onClick={(event) => {
            event.preventDefault()
            navigateToView('admin', '#administracao')
          }}><NavEmoji name="admin" />{t('nav.admin')}</a>}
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
            <NotificationBell icon={<span className="topbar-emoji" aria-hidden="true">🔔</span>} hasFamily={hasFamily}
              onOpenTarget={(hash) => navigateToView(viewFromHash(hash), hash)} />
            <ProfileMenu email={email} onSignOut={onExpire} />
          </div>
        </header>
        <main className="application-content" data-layout="application">{children}</main>
      </div>
    </div>
  )
}
