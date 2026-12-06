import { useState, type ReactNode } from 'react'
import { Button } from '../components/Visual'

function Brand() {
  return <div className="brand"><span className="brand-mark" aria-hidden="true">O</span> Oraculum</div>
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <main className="public-layout" data-layout="public">
      <div className="public-content">
        <Brand />
        {children}
      </div>
    </main>
  )
}

type ApplicationLayoutProps = {
  children: ReactNode
  email: string
  hasFamily: boolean
  onExpire: () => void
}

export function ApplicationLayout({ children, email, hasFamily, onExpire }: ApplicationLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeOnEscape(event: React.KeyboardEvent) {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false)
      document.getElementById('navigation-toggle')?.focus()
    }
  }

  return (
    <div className="application-layout" onKeyDown={closeOnEscape}>
      <aside className={`sidebar${menuOpen ? ' sidebar--open' : ''}`} id="application-navigation">
        <Brand />
        <nav aria-label="Family navigation">
          <a href="#family" onClick={() => setMenuOpen(false)}>Family</a>
          {hasFamily && <a href="#members" onClick={() => setMenuOpen(false)}>Family members</a>}
        </nav>
      </aside>
      <div className="application-body">
        <header className="topbar">
          <Button
            id="navigation-toggle"
            className="menu-toggle"
            type="button"
            variant="secondary"
            aria-label="Navigation menu"
            aria-controls="application-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >☰ <span>Menu</span></Button>
          <span className="topbar-context">Family</span>
          <div className="session">
            <span>{email}</span>
            <Button type="button" variant="secondary" onClick={onExpire}>Expire cookie</Button>
          </div>
        </header>
        <main className="application-content" data-layout="application">{children}</main>
      </div>
    </div>
  )
}
