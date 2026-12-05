import { useEffect, useState } from 'react'
import { getHealthStatus, type HealthStatus } from './services/health'
import './App.css'

function App() {
  const [status, setStatus] = useState<HealthStatus>('checking')

  useEffect(() => {
    let cancelled = false

    async function checkHealth() {
      setStatus('checking')
      const nextStatus = await getHealthStatus()
      if (!cancelled) setStatus(nextStatus)
    }

    void checkHealth()

    return () => {
      cancelled = true
    }
  }, [])

  const labels: Record<HealthStatus, string> = {
    checking: 'Checking local services',
    healthy: 'Local environment healthy',
    unhealthy: 'Backend or database unavailable',
    unreachable: 'API unreachable',
  }

  return (
    <main className="health-shell">
      <section className="health-panel" aria-live="polite">
        <p className="eyebrow">Oraculum local environment</p>
        <h1>Service status</h1>
        <div className={`status status-${status}`}>
          <span className="status-dot" aria-hidden="true" />
          <span>{labels[status]}</span>
        </div>
        <p className="health-source">Health source: /actuator/health</p>
      </section>
    </main>
  )
}

export default App
