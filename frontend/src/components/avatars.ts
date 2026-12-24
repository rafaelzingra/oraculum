import type { MemberGender } from '../types/member'

/** Bonequinho automático e estável por pessoa (Feature 053, Q1): só deriva do id, nada é guardado. */
export const avatarEmojis = ['👦🏻', '👩🏽', '👧🏼', '👦🏾', '👨🏻', '👩🏿', '🧒🏽', '👴🏼', '👵🏽', '🧑🏾', '👱🏻‍♀️', '👨🏽‍🦱'] as const
/** Grupos por gênero (Feature 055, Q1). Não informado mantém a lista da 053. */
export const maleAvatarEmojis = ['👨🏻', '👨🏼', '👨🏽', '👨🏾', '👨🏿', '👨🏽‍🦱'] as const
export const femaleAvatarEmojis = ['👩🏻', '👩🏼', '👩🏽', '👩🏾', '👩🏿', '👱🏻‍♀️'] as const
export const pastelTones = ['lilac', 'mint', 'peach', 'yellow', 'pink', 'blue'] as const
export type PastelTone = typeof pastelTones[number]

/** Hash simples e determinístico (djb2) de um texto. */
export function hashText(text: string): number {
  let hash = 5381
  for (let index = 0; index < text.length; index += 1) hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0
  return hash
}

export function avatarFor(id: string, gender: MemberGender = 'UNSPECIFIED'): { emoji: string; tone: PastelTone } {
  const hash = hashText(id)
  const emojis = gender === 'MALE' ? maleAvatarEmojis : gender === 'FEMALE' ? femaleAvatarEmojis : avatarEmojis
  // A cor usa 12 (tamanho da lista da 053) para nunca mudar com o gênero.
  return { emoji: emojis[hash % emojis.length], tone: pastelTones[Math.floor(hash / 12) % pastelTones.length] }
}
