import { useEffect, useState } from 'react'
import { expireCookie, getCurrentUser, login, register } from './services/auth'
import { getHealthStatus, type HealthStatus } from './services/health'
import type { AuthUser } from './types/auth'
import './App.css'

function App() {
  const [health, setHealth] = useState<HealthStatus>('checking')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [user, setUser] = useState<AuthUser | null>(null)

  useEffect(() => {
    let cancelled = false

    async function checkStatus() {
      const [nextHealth, authStatus] = await Promise.all([getHealthStatus(), getCurrentUser()])
      if (cancelled) return
      setHealth(nextHealth)
      setUser(authStatus.user ?? null)
    }

    void checkStatus()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleRegister() {
    const result = await register(email, password)
    setMessage(result.message)
  }

  async function handleLogin() {
    const result = await login(email, password)
    setMessage(result.message)
    if (result.ok) {
      const currentUser = await getCurrentUser()
      setUser(currentUser.user ?? null)
    }
  }

  async function handleExpire() {
    const result = await expireCookie()
    setMessage(result.message)
    if (result.ok) setUser(null)
  }

  const healthLabels: Record<HealthStatus, string> = {
    checking: 'Checking local services',
    healthy: 'Local environment healthy',
    unhealthy: 'Backend or database unavailable',
    unreachable: 'API unreachable',
  }

  return (
    <main className="app-shell">
      <section className="status-panel" aria-live="polite">
        <p className="eyebrow">Oraculum local environment</p>
        <div className={`status status-${health}`}>
          <span className="status-dot" aria-hidden="true" />
          <span>{healthLabels[health]}</span>
        </div>
      </section>

      <section className="auth-panel">
        <div>
          <p className="eyebrow">Authentication foundation</p>
          <h1>{user ? 'Authenticated' : 'Create or sign in'}</h1>
        </div>

        {user ? (
          <div className="authenticated-state">
            <p><strong>{user.email}</strong></p>
            <button type="button" onClick={handleExpire}>Expire cookie</button>
          </div>
        ) : (
          <form className="auth-form">
            <label>
              Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            <div className="form-actions">
              <button type="button" onClick={() => void handleRegister()}>Register</button>
              <button type="button" onClick={() => void handleLogin()}>Sign in</button>
            </div>
          </form>
        )}

        {message && <p className="auth-message" aria-live="polite">{message}</p>}
      </section>
    </main>
  )
}

export default App
