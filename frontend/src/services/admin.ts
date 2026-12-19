import type { AdminOverview, AdminResult } from '../types/admin'
import { translate } from '../i18n/translate'

/** Feature 052: leitura do painel. 404 (não admin) e 401 viram erro genérico; quem decide ver a tela é o backend. */
export async function getAdminOverview(): Promise<AdminResult> {
  try {
    const response = await fetch('/admin/overview')
    if (!response.ok) return { ok: false, message: translate('admin.load_failed') }
    const body: unknown = await response.json()
    if (typeof body !== 'object' || body === null) return { ok: false, message: translate('admin.load_failed') }
    return { ok: true, overview: body as AdminOverview }
  } catch {
    return { ok: false, message: translate('common.api_unreachable') }
  }
}
