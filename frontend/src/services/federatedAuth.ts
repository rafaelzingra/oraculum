import { translate } from '../i18n/translate'
import type { TranslationKey } from '../i18n/translate'

/** O backend redireciona com o texto em português na URL; aqui ele vira o texto do idioma atual. */
const FEDERATED_MESSAGES: Record<string, TranslationKey> = {
  'Google OIDC não configurado.': 'federated.not_configured',
  'Autenticação federada cancelada.': 'federated.cancelled',
  'Falha no callback federado.': 'federated.callback_failed',
  'Falha ao validar autenticação federada.': 'federated.validate_failed',
  'Falha ao autenticar pelo provedor.': 'federated.auth_failed',
  'Acesso restrito.': 'federated.access_not_allowed',
}

export function federatedErrorText(raw: string): string {
  const key = FEDERATED_MESSAGES[raw]
  return key ? translate(key) : raw
}

export function startFederatedLogin(provider: 'google'): void {
  window.location.assign(`/auth/federated/${provider}/start`)
}
