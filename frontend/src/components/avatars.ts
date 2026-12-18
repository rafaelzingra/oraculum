/** Bonequinho automático e estável por pessoa (Feature 053, Q1): só deriva do id, nada é guardado. */
export const avatarEmojis = ['👦🏻', '👩🏽', '👧🏼', '👦🏾', '👨🏻', '👩🏿', '🧒🏽', '👴🏼', '👵🏽', '🧑🏾', '👱🏻‍♀️', '👨🏽‍🦱'] as const
export const pastelTones = ['lilac', 'mint', 'peach', 'yellow', 'pink', 'blue'] as const
export type PastelTone = typeof pastelTones[number]

/** Hash simples e determinístico (djb2) de um texto. */
export function hashText(text: string): number {
  let hash = 5381
  for (let index = 0; index < text.length; index += 1) hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0
  return hash
}

export function avatarFor(id: string): { emoji: string; tone: PastelTone } {
  const hash = hashText(id)
  return { emoji: avatarEmojis[hash % avatarEmojis.length], tone: pastelTones[Math.floor(hash / avatarEmojis.length) % pastelTones.length] }
}
