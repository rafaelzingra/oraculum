import type { MemberGender } from '../types/member'
import { avatarFor } from './avatars'

/** Bonequinho de um membro: emoji e cor pastel estáveis a partir do id, com o nome embaixo. */
export function Avatar({ id, name, gender }: { id: string; name: string; gender?: MemberGender }) {
  const { emoji, tone } = avatarFor(id, gender)
  return (
    <span className="avatar">
      <span className={`avatar-face pastel pastel--${tone}`} aria-hidden="true">{emoji}</span>
      <span className="avatar-name">{name}</span>
    </span>
  )
}
