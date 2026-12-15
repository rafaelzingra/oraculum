import { FamilyAccess } from '../components/FamilyAccess'
import { BinaryControl, Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from '../components/Visual'
import type { Family } from '../types/family'
import { dayKey } from '../services/calendarDates'
import type { FamilyMember } from '../types/member'
import { Pagination } from '../components/Pagination'
import { disambiguate } from '../labels'
import { usePagination } from '../pagination'

export type Notice = { text: string; tone: MessageTone }

type FamilyPageProps = {
  family: Family | null
  familyName: string
  familyLoading: boolean
  familyLoadError: string | null
  familyMessage: Notice | null
  editingFamily: boolean
  editedFamilyName: string
  members: FamilyMember[]
  memberName: string
  editingMember: string | null
  editedMemberName: string
  editedBirthDate: string
  memberMessage: Notice | null
  membersLoading: boolean
  membersLoadError: string | null
  membersMutating: boolean
  primary: FamilyMember | undefined
  primaryLabel: string | undefined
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
  onResponsibleChange: (member: FamilyMember, responsible: boolean) => void
  onSetPrimary: (memberId?: string) => void
  onRemoveMember: (member: FamilyMember) => void
}

export function FamilyPage({
  family,
  familyName,
  familyLoading,
  familyLoadError,
  familyMessage,
  editingFamily,
  editedFamilyName,
  members,
  memberName,
  editingMember,
  editedMemberName,
  editedBirthDate,
  memberMessage,
  membersLoading,
  membersLoadError,
  membersMutating,
  primary,
  primaryLabel,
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
  onResponsibleChange,
  onSetPrimary,
  onRemoveMember,
}: FamilyPageProps) {
  const pagination = usePagination<FamilyMember, HTMLHeadingElement>(members)
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{family?.name || 'Family'}</h1>
          <p className="subtitle">Manage your family and its members.</p>
        </div>
        <span className="session-state">Authenticated</span>
      </div>
      <Panel id="family">
        {!family && (
          <div className="panel-heading">
            <h2>Family</h2>
            <p className="subtitle">Your family's shared space.</p>
          </div>
        )}
        {familyLoading ? <Message>Loading family...</Message> : family ? (
          editingFamily ? (
            <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
              <Field label="Edit family name" value={editedFamilyName} onChange={(event) => onEditedFamilyNameChange(event.target.value)} />
              <Button type="button" onClick={onSaveFamily}>Save family</Button>
              <Button type="button" variant="secondary" onClick={onCancelFamilyEdit}>Cancel family edit</Button>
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
                  <span className="family-members-count">{members.length} {members.length === 1 ? 'member' : 'members'}</span>
                )}
              </div>
              <Button type="button" variant="secondary" onClick={onBeginFamilyEdit}>Edit family</Button>
            </div>
          )
        ) : !familyLoadError ? (
          <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
            <Field label="Family name" type="text" value={familyName} onChange={(event) => onFamilyNameChange(event.target.value)} minLength={2} maxLength={50} required />
            <Button type="button" onClick={onCreateFamily}>Create family</Button>
          </form>
        ) : null}
        {familyLoadError && <Message tone="error">{familyLoadError}</Message>}
        {familyMessage && <Message tone={familyMessage.tone}>{familyMessage.text}</Message>}
      </Panel>
      {family && (
        <Panel id="members">
          <div className="panel-heading">
            <h2 tabIndex={-1} ref={pagination.headingRef}>Family members</h2>
            <p className="subtitle">People in your family.</p>
          </div>
          <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
            <Field label="Member name" type="text" value={memberName} onChange={(event) => onMemberNameChange(event.target.value)} minLength={2} maxLength={50} required />
            <Button type="button" disabled={membersLoading || membersMutating} onClick={onCreateMember}>Add member</Button>
          </form>
          {!membersLoading && !membersLoadError && (
            <div>
              {primary ? (
                <>
                  <p>Primary responsible: {primaryLabel}</p>
                  <Button type="button" variant="secondary" disabled={membersMutating} onClick={() => onSetPrimary()}>Remove primary designation</Button>
                </>
              ) : <p>No primary responsible selected.</p>}
            </div>
          )}
          {membersLoading ? <Message>Loading family members...</Message> : (
            <>
              {members.length > 0 ? (
                <List className="member-grid">
                  {pagination.pageItems.map((member) => {
                    const label = disambiguate(members, member)
                    return (
                      <ListItem key={member.id} className="member-card">
                        <div className="member-identity">
                          <span className="member-avatar" aria-hidden="true">{member.name.trim().slice(0, 1).toUpperCase()}</span>
                          <div className="member-copy">
                            <strong className="member-name">{label}</strong>
                            {member.birthDate && <span className="member-birth">Born {member.birthDate}</span>}
                            <span className={`member-role${member.primary ? ' member-role--primary' : member.responsible ? ' member-role--responsible' : ''}`}>
                              {member.primary ? 'Primary responsible' : member.responsible ? 'Responsible' : 'Family member'}
                            </span>
                          </div>
                        </div>
                        <div className="member-actions">
                          {editingMember === member.id ? (
                            <>
                              <Field label={`Edit member name ${label}`} value={editedMemberName} onChange={(event) => onEditedMemberNameChange(event.target.value)} />
                              <Field label={`Birth date ${label}`} type="date" min="1900-01-01" max={dayKey(new Date())} value={editedBirthDate}
                                onChange={(event) => onEditedBirthDateChange(event.target.value)} />
                              <Button type="button" variant="secondary" className="member-birth-clear" disabled={membersMutating || editedBirthDate === ''} aria-label={`Reset birth date ${label}`} onClick={() => onEditedBirthDateChange('')}>Clear</Button>
                              <Button type="button" disabled={membersMutating} aria-label={`Save member ${label}`} onClick={() => onSaveMember(member)}>Save</Button>
                              <Button type="button" variant="secondary" disabled={membersMutating} aria-label={`Cancel edit ${label}`} onClick={onCancelMemberEdit}>Cancel</Button>
                            </>
                          ) : (
                            <Button type="button" variant="secondary" disabled={membersMutating} aria-label={`Edit ${label}`} onClick={() => onBeginMemberEdit(member)}>Edit</Button>
                          )}
                          <BinaryControl label="Responsible" aria-label={`${label} responsible`} disabled={membersMutating} checked={member.responsible}
                            onChange={(event) => onResponsibleChange(member, event.target.checked)} />
                          {member.responsible && !member.primary && (
                            <Button type="button" variant="secondary" disabled={membersMutating} aria-label={`Make ${label} primary`} onClick={() => onSetPrimary(member.id)}>Make primary</Button>
                          )}
                          <Button type="button" variant="danger" disabled={membersMutating} aria-label={`Remove ${label}`} onClick={() => onRemoveMember(member)}>Remove</Button>
                        </div>
                      </ListItem>
                    )
                  })}
                </List>
              ) : !membersLoadError && <EmptyState>No family members yet.</EmptyState>}
              {members.length > 0 && !membersLoadError && <Pagination pagination={pagination} />}
            </>
          )}
          {membersLoadError && <Message tone="error">{membersLoadError}</Message>}
          {memberMessage && <Message tone={memberMessage.tone}>{memberMessage.text}</Message>}
        </Panel>
      )}
      {family && <FamilyAccess key={family.id} />}
    </>
  )
}
