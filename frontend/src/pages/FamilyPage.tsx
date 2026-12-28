import { useEffect, useRef, useState } from 'react'
import { FamilyAccess } from '../components/FamilyAccess'
import { BinaryControl, Button, EmptyState, Field, List, ListItem, LoadError, Message, Panel, type MessageTone } from '../components/Visual'
import type { Family } from '../types/family'
import { dayKey } from '../services/calendarDates'
import type { FamilyMember, MemberGender } from '../types/member'
import { CalendarDayDialog } from '../components/CalendarDayDialog'
import { avatarFor } from '../components/avatars'
import { GenderSelect } from '../components/GenderSelect'
import { Pagination } from '../components/Pagination'
import { disambiguate } from '../labels'
import { usePagination } from '../pagination'
import { useI18n } from '../i18n/I18nContext'
import { formatDate } from '../i18n/format'

export type Notice = { text: string; tone: MessageTone }

export type FamilyPageProps = {
  headingLevel?: 1 | 2
  family: Family | null
  familyName: string
  familyLoading: boolean
  familyLoadError: string | null
  familyLoadExpired?: boolean
  familyMessage: Notice | null
  editingFamily: boolean
  editedFamilyName: string
  members: FamilyMember[]
  memberName: string
  editingMember: string | null
  editedMemberName: string
  editedBirthDate: string
  memberGender: MemberGender
  editedGender: MemberGender
  memberMessage: Notice | null
  membersLoading: boolean
  membersLoadError: string | null
  membersLoadExpired?: boolean
  membersMutating: boolean
  onFamilyNameChange: (name: string) => void
  onEditedFamilyNameChange: (name: string) => void
  onCreateFamily: () => void
  onBeginFamilyEdit: () => void
  onCancelFamilyEdit: () => void
  onSaveFamily: () => void
  onMemberNameChange: (name: string) => void
  onCreateMember: () => void
  onBeginMemberEdit: (member: FamilyMember) => void
  onCancelMemberEdit: () => void
  onSaveMember: (member: FamilyMember) => void
  onEditedMemberNameChange: (name: string) => void
  onEditedBirthDateChange: (date: string) => void
  onGenderChange: (gender: MemberGender) => void
  onEditedGenderChange: (gender: MemberGender) => void
  onResponsibleChange: (member: FamilyMember, responsible: boolean) => void
  onSetPrimary: (memberId?: string) => void
  onRemoveMember: (member: FamilyMember) => void
  onRetryFamily: () => void
  onRetryMembers: () => void
}

export function FamilyPage({
  family,
  familyName,
  familyLoading,
  familyLoadError,
  familyLoadExpired = false,
  familyMessage,
  editingFamily,
  editedFamilyName,
  members,
  memberName,
  editingMember,
  editedMemberName,
  editedBirthDate,
  memberGender,
  editedGender,
  memberMessage,
  membersLoading,
  membersLoadError,
  membersLoadExpired = false,
  membersMutating,
  onFamilyNameChange,
  onEditedFamilyNameChange,
  onCreateFamily,
  onBeginFamilyEdit,
  onCancelFamilyEdit,
  onSaveFamily,
  onMemberNameChange,
  onCreateMember,
  onBeginMemberEdit,
  onCancelMemberEdit,
  onSaveMember,
  onEditedMemberNameChange,
  onEditedBirthDateChange,
  onGenderChange,
  onEditedGenderChange,
  onResponsibleChange,
  onSetPrimary,
  onRemoveMember,
  onRetryFamily,
  onRetryMembers,
  headingLevel = 1,
}: FamilyPageProps) {
  const { t } = useI18n()
  const [confirmingMember, setConfirmingMember] = useState<string | null>(null)
  const [openMember, setOpenMember] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  // A mensagem que já existia quando a janela abriu não é dela.
  const [baseline, setBaseline] = useState<Notice | null>(null)
  const pending = useRef<'save' | 'add' | null>(null)
  const openedMember = openMember ? members.find((member) => member.id === openMember) : undefined
  if (openMember && !openedMember && !membersLoading) setOpenMember(null)
  const dialogOpen = adding || Boolean(openedMember)
  const dialogMessage = memberMessage !== baseline ? memberMessage : null

  function openMemberDialog(id: string) {
    setBaseline(memberMessage)
    setConfirmingMember(null)
    setOpenMember(id)
  }
  function openAddDialog() {
    setBaseline(memberMessage)
    setAdding(true)
  }
  function cancelEdit() {
    pending.current = null
    onCancelMemberEdit()
  }
  function closeDialog() {
    if (editingMember) onCancelMemberEdit()
    pending.current = null
    setConfirmingMember(null)
    setOpenMember(null)
    setAdding(false)
  }
  function submitAdd() {
    pending.current = 'add'
    onCreateMember()
  }
  function submitSave(member: FamilyMember) {
    pending.current = 'save'
    onSaveMember(member)
  }
  // A janela fecha quando a ação que ela pediu termina bem; com erro, fica aberta com a mensagem.
  useEffect(() => {
    if (membersMutating || !pending.current) return
    const action = pending.current
    pending.current = null
    if (action === 'add' && memberMessage && memberMessage !== baseline && memberMessage.tone === 'success') setAdding(false)
    else if (action === 'save' && editingMember === null && memberMessage?.tone === 'success') setOpenMember(null)
  }, [membersMutating, memberMessage, baseline, editingMember])
  const Heading = headingLevel === 2 ? 'h2' : 'h1'
  const pagination = usePagination<FamilyMember, HTMLHeadingElement>(members)
  return (
    <>
      <div className="page-heading">
        <div>
          <Heading><span className="page-emoji" aria-hidden="true">🏡</span>{family?.name || t('family.title')}</Heading>
        </div>
      </div>
      <Panel id="family">
        {!family && (
          <div className="panel-heading">
            <h2>{t('family.title')}</h2>
          </div>
        )}
        {familyLoading ? <Message>{t('family.loading')}</Message> : family ? (
          editingFamily ? (
            <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
              <Field label={t('family.edit_name')} value={editedFamilyName} onChange={(event) => onEditedFamilyNameChange(event.target.value)} />
              <Button type="button" onClick={onSaveFamily}>{t('family.save_family')}</Button>
              <Button type="button" variant="secondary" onClick={onCancelFamilyEdit}>{t('family.cancel_edit')}</Button>
            </form>
          ) : (
            <div className="family-details">
              <span className="family-symbol" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3 20v-1a6 6 0 0 1 12 0v1zM16 5.2a3 3 0 0 1 0 5.6M17 14a5 5 0 0 1 4 5v1" />
                </svg>
              </span>
              <div className="family-details-copy">
                {!membersLoading && !membersLoadError && (
                  <span className="family-members-count">{t(members.length === 1 ? 'family.member_count_one' : 'family.member_count_other', { count: members.length })}</span>
                )}
              </div>
              <Button type="button" variant="secondary" onClick={onBeginFamilyEdit}>{t('family.edit')}</Button>
            </div>
          )
        ) : !familyLoadError ? (
          <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
            <Field label={t('family.name')} type="text" value={familyName} onChange={(event) => onFamilyNameChange(event.target.value)} minLength={2} maxLength={50} required />
            <Button type="button" onClick={onCreateFamily}>{t('family.create')}</Button>
          </form>
        ) : null}
        {familyLoadError && <LoadError message={familyLoadError} onRetry={onRetryFamily} canRetry={!familyLoadExpired} />}
        {familyMessage && <Message tone={familyMessage.tone}>{familyMessage.text}</Message>}
      </Panel>
      {family && (
        <Panel id="members">
          <div className="panel-heading">
            <h2 tabIndex={-1} ref={pagination.headingRef}>{t('family.members_title')}</h2>
          </div>
          {membersLoading ? <Message>{t('family.members_loading')}</Message> : (
            <>
              {members.length > 0 ? (
                <List className="settings-list">
                  {pagination.pageItems.map((member) => {
                    const label = disambiguate(members, member)
                    const { emoji, tone } = avatarFor(member.id, member.gender)
                    return (
                      <ListItem key={member.id}>
                        <button type="button" className="settings-row" aria-haspopup="dialog" onClick={() => openMemberDialog(member.id)}>
                          <span className={`avatar-face pastel pastel--${tone}`} aria-hidden="true">{emoji}</span>
                          <span className="settings-row-copy">
                            <strong className="member-name">{label}</strong>
                            <span className={`member-role${member.primary ? ' member-role--primary' : member.responsible ? ' member-role--responsible' : ''}`}>
                              {member.primary ? t('family.role_primary') : member.responsible ? t('family.role_responsible') : t('family.role_member')}
                            </span>
                          </span>
                        </button>
                      </ListItem>
                    )
                  })}
                </List>
              ) : !membersLoadError && <EmptyState>{t('family.no_members')}</EmptyState>}
              {members.length > 0 && !membersLoadError && <Pagination pagination={pagination} />}
            </>
          )}
          {membersLoadError && <LoadError message={membersLoadError} onRetry={onRetryMembers} canRetry={!membersLoadExpired} />}
          <Button type="button" variant="secondary" className="settings-add" disabled={membersLoading} aria-haspopup="dialog" onClick={openAddDialog}>{t('family.add_member_open')}</Button>
          {!dialogOpen && memberMessage && <Message tone={memberMessage.tone}>{memberMessage.text}</Message>}
        </Panel>
      )}
      {adding && (
        <CalendarDayDialog title={t('family.add_member_open')} expanded onClose={closeDialog}>
          <form className="form" onSubmit={(event) => { event.preventDefault(); submitAdd() }}>
            <Field label={t('family.member_name')} type="text" value={memberName} onChange={(event) => onMemberNameChange(event.target.value)} minLength={2} maxLength={50} required />
            <GenderSelect label={t('family.gender')} value={memberGender} onChange={onGenderChange} />
            <div className="form-actions">
              <Button type="submit" disabled={membersLoading || membersMutating}>{t('family.add_member')}</Button>
              <Button type="button" variant="secondary" disabled={membersMutating} onClick={closeDialog}>{t('family.cancel')}</Button>
            </div>
          </form>
          {dialogMessage && <Message tone={dialogMessage.tone}>{dialogMessage.text}</Message>}
        </CalendarDayDialog>
      )}
      {openedMember && (() => {
        const member = openedMember
        const label = disambiguate(members, member)
        const editing = editingMember === member.id
        return (
          <CalendarDayDialog title={label} expanded={editing} compact={!editing} onClose={closeDialog}>
            {editing ? (
              <form className="form" onSubmit={(event) => { event.preventDefault(); submitSave(member) }}>
                <Field label={t('family.edit_member_name', { label })} value={editedMemberName} onChange={(event) => onEditedMemberNameChange(event.target.value)} />
                <Field label={t('family.birth_date', { label })} type="date" min="1900-01-01" max={dayKey(new Date())} value={editedBirthDate}
                  onChange={(event) => onEditedBirthDateChange(event.target.value)} />
                <GenderSelect label={t('family.gender_aria', { label })} value={editedGender} onChange={onEditedGenderChange} disabled={membersMutating} />
                <Button type="button" variant="secondary" className="member-birth-clear" disabled={membersMutating || editedBirthDate === ''} aria-label={t('family.reset_birth_date', { label })} onClick={() => onEditedBirthDateChange('')}>{t('family.clear')}</Button>
                <div className="form-actions">
                  <Button type="submit" disabled={membersMutating} aria-label={t('family.save_member_aria', { label })}>{t('family.save')}</Button>
                  <Button type="button" variant="secondary" disabled={membersMutating} aria-label={t('family.cancel_edit_aria', { label })} onClick={cancelEdit}>{t('family.cancel')}</Button>
                </div>
              </form>
            ) : (
              <div className="settings-actions">
                {member.birthDate && <span className="member-birth">{t('family.born', { date: formatDate(member.birthDate) })}</span>}
                <Button type="button" variant="secondary" disabled={membersMutating} aria-label={t('family.edit_aria', { label })} onClick={() => { setConfirmingMember(null); onBeginMemberEdit(member) }}>{t('family.edit_short')}</Button>
                <BinaryControl label={t('family.responsible_checkbox')} aria-label={t('family.responsible_aria', { label })} disabled={membersMutating} checked={member.responsible}
                  onChange={(event) => onResponsibleChange(member, event.target.checked)} />
                {member.responsible && !member.primary && (
                  <Button type="button" variant="secondary" disabled={membersMutating} aria-label={t('family.make_primary_aria', { label })} onClick={() => onSetPrimary(member.id)}>{t('family.make_primary')}</Button>
                )}
                {member.primary && (
                  <Button type="button" variant="secondary" disabled={membersMutating} onClick={() => onSetPrimary()}>{t('family.remove_primary')}</Button>
                )}
                {confirmingMember === member.id ? (
                  <div className="delete-confirmation">
                    <span>{t('family.remove_question', { name: label })}</span>
                    <div className="item-actions">
                      <Button type="button" variant="danger" disabled={membersMutating} aria-label={t('family.remove_confirm_aria', { label })}
                        onClick={() => { setConfirmingMember(null); onRemoveMember(member) }}>{t('family.remove_confirm')}</Button>
                      <Button type="button" variant="secondary" disabled={membersMutating} aria-label={t('family.keep_aria', { label })}
                        onClick={() => setConfirmingMember(null)}>{t('family.keep')}</Button>
                    </div>
                  </div>
                ) : (
                  <Button type="button" variant="danger" disabled={membersMutating} aria-label={t('family.remove_aria', { label })}
                    onClick={() => { cancelEdit(); setConfirmingMember(member.id) }}>{t('family.remove')}</Button>
                )}
              </div>
            )}
            {dialogMessage && <Message tone={dialogMessage.tone}>{dialogMessage.text}</Message>}
          </CalendarDayDialog>
        )
      })()}
      {family && <FamilyAccess key={family.id} />}
    </>
  )
}
