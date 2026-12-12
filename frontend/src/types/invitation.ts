export type FamilyUser = { email: string }

export type GeneratedInvitation = { token: string; expiresAt: string }

export type Loaded<T> =
  | { ok: true; value: T }
  | { ok: false; message: string; authExpired?: boolean }
