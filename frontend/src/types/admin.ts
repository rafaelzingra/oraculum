/** Feature 052: resposta de `GET /admin/overview`. Cada bloco é independente; `null` é "sem valor". */
export type BlockStatus = 'ok' | 'empty' | 'error'

type Block = { status: BlockStatus; readAt: string; message?: string }

export type AdminDay = { date: string; logins: number; people: number }

export type AdminOverview = {
  region: Block & { value: string | null }
  deploy: Block & { version: string | null; deployedAt: string | null }
  availability: Block & { last24h: number | null; last30d: number | null }
  lambda: Block & { invocations: number | null; errors: number | null; avgDurationMs: number | null; coldStarts: number | null }
  cost: Block & { spentUsd: number | null; limitUsd: number | null }
  access: Block & { since: string | null; totalLogins: number | null; totalPeople: number | null; days: AdminDay[] | null }
}

export type AdminResult = { ok: true; overview: AdminOverview } | { ok: false; message: string }
