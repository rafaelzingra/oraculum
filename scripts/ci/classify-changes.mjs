import { spawnSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const sha = /^[a-f0-9]{40}$/i
const documentPath = (path) =>
  path === 'README.md' || path === 'frontend/README.md' || path === 'backend/HELP.md' ||
  /^(docs|specs|\.specify)\/.+\.md$/.test(path) ||
  (/^\.github\/.+\.md$/.test(path) && !path.startsWith('.github/workflows/'))

export function classifyRawDiff(raw) {
  if (!raw || !raw.endsWith('\0')) return 'full'
  const fields = raw.slice(0, -1).split('\0')
  if (fields.length % 2 !== 0) return 'full'
  for (let i = 0; i < fields.length; i += 2) {
    const header = /^:(\d{6}) (\d{6}) ([a-f0-9]{40}) ([a-f0-9]{40}) ([AMD])$/.exec(fields[i])
    if (!header || !documentPath(fields[i + 1])) return 'full'
    const [, before, after, , , status] = header
    if (status === 'A' && (before !== '000000' || after !== '100644')) return 'full'
    if (status === 'D' && (before !== '100644' || after !== '000000')) return 'full'
    if (status === 'M' && (before !== '100644' || after !== '100644')) return 'full'
  }
  return 'docs'
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const base = process.env.CI_BASE_SHA
  const head = process.env.CI_SOURCE_SHA
  if (!sha.test(base ?? '') || !sha.test(head ?? '')) {
    console.error('Classification requires valid base and PR source revisions.')
    process.exitCode = 1
  } else {
    const diff = spawnSync('git', ['diff', '--raw', '-z', '--no-abbrev', '--no-renames',
      '--no-ext-diff', '--no-textconv', `${base}...${head}`, '--'], { encoding: 'utf8' })
    if (diff.error || diff.status !== 0) {
      console.error(`Unable to classify PR changes: ${diff.error?.message ?? diff.stderr.trim()}`)
      process.exitCode = 1
    } else {
      const scope = classifyRawDiff(diff.stdout)
      console.log(`Classification: ${scope}; base: ${base}; source: ${head}`)
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `scope=${scope}\n`)
    }
  }
}
