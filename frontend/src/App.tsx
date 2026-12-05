import { useEffect, useState } from 'react'
import { expireCookie, getCurrentUser, login, register } from './services/auth'
import { getHealthStatus, type HealthStatus } from './services/health'
import { createFamily, getCurrentFamily } from './services/family'
import { createFamilyMember, listFamilyMembers, removeFamilyMember, updateMemberResponsible } from './services/member'
import { startFederatedLogin } from './services/federatedAuth'
import type { AuthUser } from './types/auth'
import type { Family } from './types/family'
import type { FamilyMember } from './types/member'
import './App.css'

function App() {
  const [health, setHealth] = useState<HealthStatus>('checking')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [user, setUser] = useState<AuthUser | null>(null)
  const [family, setFamily] = useState<Family | null>(null)
  const [familyName, setFamilyName] = useState('')
  const [familyMessage, setFamilyMessage] = useState('')
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [memberName, setMemberName] = useState('')
  const [memberMessage, setMemberMessage] = useState('')

  useEffect(() => {
    let cancelled = false

    async function checkStatus() {
      const federatedError = new URLSearchParams(window.location.search).get('federatedError')
      if (federatedError && !cancelled) setMessage(federatedError)

      const [nextHealth, authStatus] = await Promise.all([getHealthStatus(), getCurrentUser()])
      if (cancelled) return
      setHealth(nextHealth)
      setUser(authStatus.user ?? null)
      if (authStatus.user) {
        const familyStatus = await getCurrentFamily()
        if (!cancelled) {
          setFamily(familyStatus.family ?? null)
          setFamilyMessage(familyStatus.family ? '' : familyStatus.message)
          if (familyStatus.family) {
            const membersStatus = await listFamilyMembers()
            if (!cancelled) {
              setMembers(membersStatus.members)
              setMemberMessage(membersStatus.members.length === 0 ? 'No family members yet.' : '')
            }
          }
        }
      }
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
      if (currentUser.user) {
        const familyStatus = await getCurrentFamily()
        setFamily(familyStatus.family ?? null)
        setFamilyMessage(familyStatus.family ? '' : familyStatus.message)
        if (familyStatus.family) {
          const membersStatus = await listFamilyMembers()
          setMembers(membersStatus.members)
          setMemberMessage(membersStatus.members.length === 0 ? 'No family members yet.' : '')
        }
      }
    }
  }

  async function handleExpire() {
    const result = await expireCookie()
    setMessage(result.message)
    if (result.ok) {
      setUser(null)
      setFamily(null)
      setFamilyName('')
      setFamilyMessage('')
      setMembers([])
      setMemberName('')
      setMemberMessage('')
    }
  }

  async function handleCreateFamily() {
    const result = await createFamily(familyName)
    setFamilyMessage(result.message)
    if (result.family) {
      setFamily(result.family)
      setFamilyName('')
      setMemberMessage('No family members yet.')
    }
  }

  async function handleCreateMember() {
    const result = await createFamilyMember(memberName)
    setMemberMessage(result.message)
    if (result.member) {
      setMembers((current) => [...current, result.member as FamilyMember])
      setMemberName('')
    }
  }

  async function handleResponsible(member: FamilyMember, responsible: boolean) {
    const result = await updateMemberResponsible(member.id, responsible)
    setMemberMessage(result.message)
    if (result.member) {
      setMembers((current) => current.map((item) => item.id === result.member?.id ? result.member : item))
    }
  }

  async function handleRemoveMember(member: FamilyMember) {
    const result = await removeFamilyMember(member.id)
    setMemberMessage(result.message)
    if (result.ok) {
      setMembers((current) => current.filter((item) => item.id !== member.id))
    }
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
            <div className="federated-actions">
              <button type="button" onClick={() => startFederatedLogin('microsoft')}>Sign in with Microsoft</button>
              <button type="button" onClick={() => startFederatedLogin('google')}>Sign in with Google</button>
            </div>
          </form>
        )}

        {message && <p className="auth-message" aria-live="polite">{message}</p>}

        {user && (
          <section className="family-panel">
            <p className="eyebrow">Family foundation</p>
            {family ? (
              <div className="family-state">
                <p><strong>{family.name}</strong></p>
                <p className="family-id">{family.id}</p>
              </div>
            ) : (
              <form className="family-form">
                <label>
                  Family name
                  <input
                    type="text"
                    value={familyName}
                    onChange={(event) => setFamilyName(event.target.value)}
                    minLength={2}
                    maxLength={50}
                    required
                  />
                </label>
                <button type="button" onClick={() => void handleCreateFamily()}>Create family</button>
              </form>
            )}
            {familyMessage && <p className="family-message" aria-live="polite">{familyMessage}</p>}

            {family && (
              <section className="members-panel">
                <p className="eyebrow">Family members</p>
                <form className="member-form">
                  <label>
                    Member name
                    <input
                      type="text"
                      value={memberName}
                      onChange={(event) => setMemberName(event.target.value)}
                      minLength={2}
                      maxLength={50}
                      required
                    />
                  </label>
                  <button type="button" onClick={() => void handleCreateMember()}>Add member</button>
                </form>

                {members.length > 0 ? (
                  <ul className="members-list">
                    {members.map((member) => (
                      <li key={member.id} className="member-row">
                        <span>{member.name}</span>
                        <label className="responsible-control">
                          <input
                            type="checkbox"
                            aria-label={`${member.name} responsible`}
                            checked={member.responsible}
                            onChange={(event) => void handleResponsible(member, event.target.checked)}
                          />
                          Responsible
                        </label>
                        <button
                          type="button"
                          aria-label={`Remove ${member.name}`}
                          onClick={() => void handleRemoveMember(member)}
                        >Remove</button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {memberMessage && <p className="member-message" aria-live="polite">{memberMessage}</p>}
              </section>
            )}
          </section>
        )}
      </section>
    </main>
  )
}

export default App
