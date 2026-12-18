import { avatarFor } from './avatars'

/** Bonequinho de um membro: emoji e cor pastel estáveis a partir do id, com o nome embaixo. */
export function Avatar({ id, name }: { id: string; name: string }) {
  const { emoji, tone } = avatarFor(id)
  return (
    <span className="avatar">
      <span className={`avatar-face pastel pastel--${tone}`} aria-hidden="true">{emoji}</span>
      <span className="avatar-name">{name}</span>
    </span>
  )
}
