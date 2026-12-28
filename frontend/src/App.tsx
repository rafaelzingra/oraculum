import { useCallback, useEffect, useRef, useState } from 'react'
import { InvitationScreen } from './components/InvitationScreen'
import { Button, EmptyState, Field, Message, Panel } from './components/Visual'
import { ApplicationLayout, PublicLayout, viewFromHash, type ViewName } from './layout/Layouts'
import type { Notice } from './pages/FamilyPage'
import { SettingsPage } from './pages/SettingsPage'
import { DashboardPage } from './pages/DashboardPage'
import { CalendarPage } from './pages/CalendarPage'
import { PantryPage } from './pages/PantryPage'
import { RecipesPage } from './pages/RecipesPage'
import { ShoppingPage } from './pages/ShoppingPage'
import { InsightsPage } from './pages/InsightsPage'
import { navigateHash } from './shoppingRoute'
import { SESSION_TIMEOUT_MS, signOut, getCurrentUser, login, register } from './services/auth'
import { clearOffline, readOffline, rememberIdentity, type OfflineData } from './services/offlineStore'
import { clearShellCache } from './services/serviceWorker'
import { createFamily, getCurrentFamily, updateFamilyName } from './services/family'
import { clearPrimary, createFamilyMember, listFamilyMembers, removeFamilyMember, selectPrimary, updateMemberBirthDate, updateMemberGender, updateMemberName, updateMemberResponsible } from './services/member'
import { federatedErrorText, startFederatedLogin } from './services/federatedAuth'
import { capturePendingInvite, clearPendingInvite } from './services/invitation'
import type { AuthUser } from './types/auth'
import type { Family, FamilyResult } from './types/family'
import type { FamilyMember, MemberGender } from './types/member'
import { disambiguate } from './labels'
import { useI18n } from './i18n/I18nContext'
import { translate } from './i18n/translate'
import { getLanguage, isLanguage, type Language } from './i18n/currentLanguage'
import { saveAccountLanguage } from './services/language'
import type { Product } from './types/product'
import './App.css'

/** Guardado que dá para abrir sem sinal (Feature 077); com `userId`, só se for da mesma conta. */
function openableOffline(userId?: string): OfflineData | null {
  const stored = readOffline()
  if (!stored || (stored.items === null && stored.queue.length === 0)) return null
  return userId === undefined || stored.userId === userId ? stored : null
}

function App() {
  const { t, language, applyAccountLanguage, setSessionActive } = useI18n()
  const registeredLanguage = useRef<Language | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<Notice | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [pendingInvite, setPendingInvite] = useState<string | null>(() => capturePendingInvite())
  const [loginError] = useState(() => new URLSearchParams(window.location.search).get('federatedError'))
  const [family, setFamily] = useState<Family | null>(null)
  const [activeView, setActiveView] = useState<ViewName>(() => viewFromHash(window.location.hash))
  const [productCatalog, setProductCatalog] = useState<{ familyId: string; products: Product[] } | null>(null)
  const [familyName, setFamilyName] = useState('')
  const [editingFamily, setEditingFamily] = useState(false)
  const [editedFamilyName, setEditedFamilyName] = useState('')
  const [familyMessage, setFamilyMessage] = useState<Notice | null>(null)
  const [familyLoading, setFamilyLoading] = useState(false)
  const [familyLoadError, setFamilyLoadError] = useState<string | null>(null)
  const [familyLoadExpired, setFamilyLoadExpired] = useState(false)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [memberName, setMemberName] = useState('')
  const [editingMember, setEditingMember] = useState<string | null>(null)
  const [editedMemberName, setEditedMemberName] = useState('')
  const [editedBirthDate, setEditedBirthDate] = useState('')
  const [memberGender, setMemberGender] = useState<MemberGender>('UNSPECIFIED')
  const [editedGender, setEditedGender] = useState<MemberGender>('UNSPECIFIED')
  const [memberMessage, setMemberMessage] = useState<Notice | null>(null)
  const [membersLoading, setMembersLoading] = useState(false)
  const [membersLoadError, setMembersLoadError] = useState<string | null>(null)
  const [membersLoadExpired, setMembersLoadExpired] = useState(false)
  const [membersMutating, setMembersMutating] = useState(false)
  const memberMutationPending = useRef(false)
  /** Conta da sessão atual, para a identidade guardada da Feature 077. */
  const currentUserId = useRef<AuthUser | null>(null)
  /** Feature 077: aberto sem sinal com a lista guardada; só a lista funciona, o resto pede internet. */
  const [offlineMode, setOfflineMode] = useState(false)

  /**
   * `openStored` (abertura e login): sem resposta da família e com lista guardada da mesma conta, abre sem sinal.
   * `loaded`: resposta que quem chamou já tem.
   */
  async function loadFamily({ isCancelled = () => false, openStored = false, loaded }: {
    isCancelled?: () => boolean; openStored?: boolean; loaded?: FamilyResult
  } = {}) {
    setFamilyLoading(true)
    const account = currentUserId.current
    const stored = openStored && account ? openableOffline(account.id) : null
    const familyStatus = loaded ?? await getCurrentFamily(stored ? SESSION_TIMEOUT_MS : undefined)
    if (isCancelled()) return
    if (stored && account && familyStatus.unreachable) {
      // A pessoa pode ter saído da conta enquanto a família não respondia.
      if (currentUserId.current === account) enterOfflineMode(stored, account)
      setFamilyLoading(false)
      return
    }
    if (!familyStatus.ok) {
      setFamilyLoadError(familyStatus.message)
      setFamilyLoadExpired(familyStatus.authExpired === true)
      setFamilyLoading(false)
      return
    }
    setFamilyLoadError(null)
    // Feature 077: conta ou família diferente da guardada neste celular apaga a lista guardada, antes de a tela abrir.
    if (familyStatus.family && currentUserId.current) rememberIdentity(currentUserId.current.id, familyStatus.family.id, currentUserId.current.email)
    setFamily(familyStatus.family ?? null)
    setFamilyMessage(familyStatus.family ? null : {
      text: familyStatus.message,
      tone: familyStatus.ok ? 'info' : 'error',
    })
    setFamilyLoading(false)
    if (familyStatus.family) {
      setMembersLoading(true)
      const membersStatus = await listFamilyMembers()
      if (isCancelled()) return
      if (membersStatus.ok) {
        setMembers(membersStatus.members)
        setMembersLoadError(null)
      } else {
        setMembersLoadError(membersStatus.message)
        setMembersLoadExpired(membersStatus.authExpired === true)
      }
      setMembersLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function checkStatus() {
      const federatedError = new URLSearchParams(window.location.search).get('federatedError')
      if (federatedError) setMessage({ text: federatedErrorText(federatedError), tone: 'error' })

      // O limite só vale se há o que abrir sem sinal; sem lista guardada, espera a resposta (R14).
      const authStatus = await getCurrentUser(openableOffline() ? SESSION_TIMEOUT_MS : undefined)
      if (cancelled) return
      if (isLanguage(authStatus.user?.language)) applyAccountLanguage(authStatus.user.language)
      const stored = !authStatus.user && authStatus.unreachable ? openableOffline() : null
      if (stored) {
        enterOfflineMode(stored)
        return
      }
      currentUserId.current = authStatus.user ?? null
      setUser(authStatus.user ?? null)
      setCheckingSession(false)
      if (authStatus.user) await loadFamily({ isCancelled: () => cancelled, openStored: true })
    }

    void checkStatus()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => setSessionActive(user !== null), [user, setSessionActive])

  /** Abertura sem sinal (Q4): conta e família vêm do que ficou guardado e a rota vai para a lista. */
  function enterOfflineMode(stored: OfflineData, account: AuthUser = { id: stored.userId, email: stored.email }) {
    window.history.replaceState(null, '', '#shopping-list/list')
    currentUserId.current = account
    setUser(account)
    setFamily({ id: stored.familyId, name: '' })
    setProductCatalog({ familyId: stored.familyId, products: stored.products })
    setActiveView('shopping')
    setOfflineMode(true)
    setCheckingSession(false)
  }

  // Em modo sem sinal a sessão é consultada de novo quando o sinal volta, ao voltar à aba e a cada 10 s com a aba visível.
  useEffect(() => {
    if (!offlineMode) return
    let running = false
    let left = false
    async function recheck() {
      if (running || document.visibilityState !== 'visible') return
      running = true
      try {
        await checkServer()
      } finally {
        running = false
      }
    }
    async function checkServer() {
      const account = currentUserId.current
      const status = await getCurrentUser(SESSION_TIMEOUT_MS)
      if (left) return
      let loaded: FamilyResult | undefined
      if (status.user && status.user.id === account?.id) {
        // Mesma conta: só sai do modo sem sinal quando a família também responder.
        loaded = await getCurrentFamily(SESSION_TIMEOUT_MS)
        if (left || currentUserId.current !== account) return
        if (!loaded.ok && !loaded.authExpired) return
      }
      if (status.user && !loaded?.authExpired) {
        if (isLanguage(status.user.language)) applyAccountLanguage(status.user.language)
        currentUserId.current = status.user
        // Outra conta apaga o que ficou guardado antes de qualquer envio (R11, R12).
        rememberIdentity(status.user.id, null, status.user.email)
        setUser(status.user)
        // A lista da conta anterior sai da tela antes de a família nova carregar.
        if (!loaded) setFamily(null)
        setOfflineMode(false)
        await loadFamily({ loaded })
      } else if (status.authExpired || loaded?.authExpired) {
        // Sessão vencida: pede para entrar; a lista e a fila continuam guardadas até a pessoa entrar de novo.
        currentUserId.current = null
        setOfflineMode(false)
        setUser(null)
        setFamily(null)
        setProductCatalog(null)
        setMessage({ text: translate('family.please_sign_in'), tone: 'error' })
      }
    }
    const timer = setInterval(() => void recheck(), 10000)
    const onVisible = () => void recheck()
    window.addEventListener('online', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      left = true
      clearInterval(timer)
      window.removeEventListener('online', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offlineMode])

  // Troca de idioma: avisos e erros em estado voltam no idioma antigo; limpa e relê só o que falhou ou ficou vazio (Q5, Q6).
  const lastLanguage = useRef(language)
  useEffect(() => {
    if (lastLanguage.current === language) return
    lastLanguage.current = language
    setMessage(null)
    setFamilyMessage(null)
    setMemberMessage(null)
    if (user && (familyLoadError || membersLoadError || !family)) void loadFamily()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language])

  useEffect(() => {
    function updateView() {
      if (window.location.hash.startsWith('#invite=')) setPendingInvite(capturePendingInvite())
      setActiveView(viewFromHash(window.location.hash))
    }

    window.addEventListener('hashchange', updateView)
    return () => window.removeEventListener('hashchange', updateView)
  }, [])

  async function handleRegister() {
    const result = await register(email, password)
    // Conta nova ainda não tem preferência: o idioma escolhido na tela vale e é gravado no primeiro login.
    if (result.ok) registeredLanguage.current = getLanguage()
    setMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
  }

  async function handleLogin() {
    const result = await login(email, password)
    setMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.ok) {
      const currentUser = await getCurrentUser()
      if (!currentUser.user) {
        setMessage({ text: currentUser.message, tone: 'error' })
        return
      }
      if (registeredLanguage.current) {
        void saveAccountLanguage(registeredLanguage.current)
        registeredLanguage.current = null
      } else if (isLanguage(currentUser.user.language)) applyAccountLanguage(currentUser.user.language)
      currentUserId.current = currentUser.user
      rememberIdentity(currentUser.user.id, null, currentUser.user.email)
      setUser(currentUser.user)
      setActiveView('dashboard')
      await loadFamily({ openStored: true })
    }
  }

  function dismissInvite() {
    clearPendingInvite()
    setPendingInvite(null)
    setActiveView('settings')
  }

  function handleJoined(joined: Family) {
    clearPendingInvite()
    setPendingInvite(null)
    setFamily(joined)
    setActiveView('settings')
    navigateHash('#settings/family')
    setMessage({ text: translate('app.joined', { name: joined.name }), tone: 'success' })
    void loadFamily()
  }

  async function handleExpire() {
    const result = await signOut()
    setMessage(result.ok ? null : { text: result.message, tone: 'error' })
    if (result.ok) {
      // Sair apaga a lista guardada e a cópia do aplicativo (R11, C7).
      clearOffline()
      clearShellCache()
      currentUserId.current = null
      setUser(null)
      setFamily(null)
      setProductCatalog(null)
      setActiveView('settings')
      setEmail('')
      setPassword('')
      setFamilyName('')
      setEditingFamily(false)
      setEditedFamilyName('')
      setFamilyMessage(null)
      setFamilyLoading(false)
      setFamilyLoadError(null)
      setMembers([])
      setMemberName('')
      setEditingMember(null)
      setEditedMemberName('')
      setEditedBirthDate('')
      setMemberGender('UNSPECIFIED')
      setEditedGender('UNSPECIFIED')
      setMemberMessage(null)
      setMembersLoading(false)
      setMembersLoadError(null)
      setMembersMutating(false)
    }
  }

  async function handleCreateFamily() {
    const result = await createFamily(familyName)
    setFamilyMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      setFamily(result.value)
      setActiveView('settings')
      navigateHash('#settings/family')
      setFamilyName('')
      setMembers([])
      setMembersLoadError(null)
      setMemberMessage(null)
    } else if (result.outcome === 'unknown') {
      const current = await getCurrentFamily()
      if (current.ok) {
        setFamily(current.family ?? null)
        setFamilyLoadError(null)
        if (current.family) await refreshMembers()
      } else {
        setFamilyLoadError(translate(current.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'))
        setFamilyLoadExpired(current.authExpired === true)
      }
    }
  }

  async function refreshMembers() {
    const current = await listFamilyMembers()
    if (current.ok) {
      setMembers(current.members)
      setMembersLoadError(null)
    } else {
      setMembersLoadError(translate(current.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'))
      setMembersLoadExpired(current.authExpired === true)
    }
  }

  /** "Tentar de novo" da família: repete só a leitura da família; os membros só entram se ainda não tinham sido pedidos. */
  async function retryFamily() {
    const hadFamily = family !== null
    setFamilyLoadError(null)
    setFamilyLoadExpired(false)
    const current = await getCurrentFamily()
    if (!current.ok) {
      setFamilyLoadError(current.message)
      setFamilyLoadExpired(current.authExpired === true)
      return
    }
    setFamily(current.family ?? null)
    setFamilyMessage(current.family ? null : { text: current.message, tone: 'info' })
    if (current.family && !hadFamily) await refreshMembers()
  }

  async function retryMembers() {
    setMembersLoadError(null)
    setMembersLoadExpired(false)
    setMembersLoading(true)
    await refreshMembers()
    setMembersLoading(false)
  }

  async function runMemberMutation(action: () => Promise<void>) {
    if (memberMutationPending.current) return
    memberMutationPending.current = true
    setMembersMutating(true)
    try {
      await action()
    } finally {
      memberMutationPending.current = false
      setMembersMutating(false)
    }
  }

  async function handleUpdateFamily() {
    const name = editedFamilyName.trim()
    if (name.length < 2 || name.length > 50) {
      setFamilyMessage({ text: translate('app.family_name_length'), tone: 'error' })
      return
    }
    const result = await updateFamilyName(name)
    setFamilyMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      setFamily(result.value)
      setEditingFamily(false)
    } else if (result.outcome === 'unknown') {
      setEditingFamily(false)
      const current = await getCurrentFamily()
      if (current.ok) {
        setFamily(current.family ?? null)
        setFamilyLoadError(null)
      } else {
        setFamilyLoadError(translate(current.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'))
        setFamilyLoadExpired(current.authExpired === true)
      }
    }
  }

  async function handleCreateMember() {
    const result = await createFamilyMember(memberName, memberGender)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      const member = result.value
      setMembers((current) => [...current, member])
      setMemberName('')
      setMemberGender('UNSPECIFIED')
    } else if (result.outcome === 'unknown') {
      await refreshMembers()
    }
  }

  async function handleResponsible(member: FamilyMember, responsible: boolean) {
    const result = await updateMemberResponsible(member.id, responsible)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      const updatedMember = result.value
      setMembers((current) => current.map((item) => item.id === updatedMember.id ? updatedMember : item))
    } else if (result.outcome === 'unknown') {
      await refreshMembers()
    }
  }

  async function handleUpdateMember(member: FamilyMember) {
    const name = editedMemberName.trim()
    if (name.length < 2 || name.length > 50) {
      setMemberMessage({ text: translate('app.member_name_length'), tone: 'error' })
      return
    }
    const birthDate = editedBirthDate === '' ? null : editedBirthDate
    const birthChanged = birthDate !== (member.birthDate ?? null)
    const result = await updateMemberName(member.id, name)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      setMembers((current) => current.map((item) => item.id === member.id ? result.value : item))
      if (birthChanged) {
        const birth = await updateMemberBirthDate(member.id, birthDate)
        setMemberMessage({ text: birth.message, tone: birth.outcome === 'success' ? 'success' : 'error' })
        if (birth.outcome === 'success') {
          setMembers((current) => current.map((item) => item.id === member.id ? birth.value : item))
        } else if (birth.outcome === 'rejected') {
          return
        } else {
          await refreshMembers()
        }
      }
      if (editedGender !== member.gender) {
        const gender = await updateMemberGender(member.id, editedGender)
        setMemberMessage({ text: gender.message, tone: gender.outcome === 'success' ? 'success' : 'error' })
        if (gender.outcome === 'success') {
          setMembers((current) => current.map((item) => item.id === member.id ? gender.value : item))
        } else if (gender.outcome === 'rejected') {
          return
        } else {
          await refreshMembers()
        }
      }
      setEditingMember(null)
    } else if (result.outcome === 'unknown') {
      setEditingMember(null)
      await refreshMembers()
    }
  }

  async function handleRemoveMember(member: FamilyMember) {
    const result = await removeFamilyMember(member.id)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') setMembers((current) => current.filter((item) => item.id !== member.id))
    else if (result.outcome === 'unknown') await refreshMembers()
  }

  async function handlePrimary(memberId?: string) {
    const result = memberId ? await selectPrimary(memberId) : await clearPrimary()
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') setMembers(result.value)
    else if (result.outcome === 'unknown') await refreshMembers()
  }

  const primary = members.find((member) => member.primary)
  const familyId = family?.id
  const updateProducts = useCallback((products: Product[]) => {
    if (familyId) setProductCatalog({ familyId, products })
  }, [familyId])
  const products = familyId && productCatalog?.familyId === familyId ? productCatalog.products : []
  const primaryLabel = primary && disambiguate(members, primary)

  if (pendingInvite && !checkingSession) {
    return (
      <PublicLayout>
        <InvitationScreen
          token={pendingInvite}
          email={user?.email ?? null}
          hasFamily={familyLoading ? undefined : Boolean(family)}
          loginError={loginError ? federatedErrorText(loginError) : null}
          onJoined={handleJoined}
          onAuthExpired={() => {
            setUser(null)
            setFamily(null)
          }}
          onDismiss={dismissInvite}
        />
      </PublicLayout>
    )
  }

  if (!user) {
    return (
      <PublicLayout>
        <Panel className="auth-panel">
          <div className="panel-heading">
            <p className="eyebrow">{t('login.welcome')}</p>
            <h1>{checkingSession ? t('login.checking_title') : t('login.title')}</h1>
            <p className="subtitle">{t('login.subtitle')}</p>
          </div>
          {checkingSession ? <Message>{t('login.checking')}</Message> : (
            <>
            <Button type="button" className="auth-google" onClick={() => startFederatedLogin('google')}>{t('login.google')}</Button>
            <form className="form" onSubmit={(event) => event.preventDefault()}>
              <Field label={t('login.email')} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <Field label={t('login.password')} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <div className="form-actions">
                <Button type="button" variant="secondary" onClick={() => void handleLogin()}>{t('login.sign_in')}</Button>
                <Button type="button" variant="secondary" onClick={() => void handleRegister()}>{t('login.register')}</Button>
              </div>
            </form>
            </>
          )}
          {message && <Message tone={message.tone}>{message.text}</Message>}
        </Panel>
      </PublicLayout>
    )
  }

  return (
    <ApplicationLayout email={user.email} hasFamily={Boolean(family)} isAdmin={user.admin === true} onNavigate={setActiveView}
      onExpire={() => void handleExpire()} pendingChanges={() => readOffline()?.queue.length ?? 0}>
      {message && <Message tone={message.tone}>{message.text}</Message>}
      {offlineMode && activeView !== 'shopping' ? (
        <EmptyState>{t('offline.needs_internet')}</EmptyState>
      ) : activeView === 'dashboard' && family ? (
        <DashboardPage key={family.id} />
      ) : activeView === 'shopping' && family ? (
        <ShoppingPage key={family.id} familyId={family.id} products={products} onProductsChange={updateProducts} offline={offlineMode} />
      ) : activeView === 'pantry' && family ? (
        <PantryPage key={family.id} />
      ) : activeView === 'insights' && family ? (
        <InsightsPage key={family.id} />
      ) : activeView === 'recipes' && family ? (
        <RecipesPage key={family.id} />
      ) : activeView === 'calendar' && family ? (
        <CalendarPage key={family.id} />
      ) : (
        <SettingsPage
          products={products}
          onProductsChange={updateProducts}
          isAdmin={user.admin === true}
          family={family}
          familyName={familyName}
          familyLoading={familyLoading}
          familyLoadError={familyLoadError}
          familyLoadExpired={familyLoadExpired}
          onRetryFamily={() => void retryFamily()}
          onRetryMembers={() => void retryMembers()}
          familyMessage={familyMessage}
          editingFamily={editingFamily}
          editedFamilyName={editedFamilyName}
          members={members}
          memberName={memberName}
          editingMember={editingMember}
          editedMemberName={editedMemberName}
          editedBirthDate={editedBirthDate}
          memberGender={memberGender}
          editedGender={editedGender}
          memberMessage={memberMessage}
          membersLoading={membersLoading}
          membersLoadError={membersLoadError}
          membersLoadExpired={membersLoadExpired}
          membersMutating={membersMutating}
          primary={primary}
          primaryLabel={primaryLabel}
          onFamilyNameChange={setFamilyName}
          onEditedFamilyNameChange={setEditedFamilyName}
          onCreateFamily={() => void handleCreateFamily()}
          onBeginFamilyEdit={() => {
            if (family) {
              setEditedFamilyName(family.name)
              setEditingFamily(true)
            }
          }}
          onCancelFamilyEdit={() => setEditingFamily(false)}
          onSaveFamily={() => void handleUpdateFamily()}
          onMemberNameChange={setMemberName}
          onCreateMember={() => void runMemberMutation(handleCreateMember)}
          onBeginMemberEdit={(member) => {
            setEditedMemberName(member.name)
            setEditedBirthDate(member.birthDate ?? '')
            setEditedGender(member.gender)
            setEditingMember(member.id)
          }}
          onCancelMemberEdit={() => setEditingMember(null)}
          onSaveMember={(member) => void runMemberMutation(() => handleUpdateMember(member))}
          onEditedMemberNameChange={setEditedMemberName}
          onEditedBirthDateChange={setEditedBirthDate}
          onGenderChange={setMemberGender}
          onEditedGenderChange={setEditedGender}
          onResponsibleChange={(member, responsible) => void runMemberMutation(() => handleResponsible(member, responsible))}
          onSetPrimary={(memberId) => void runMemberMutation(() => handlePrimary(memberId))}
          onRemoveMember={(member) => void runMemberMutation(() => handleRemoveMember(member))}
        />
      )}
    </ApplicationLayout>
  )
}

export default App
