import { spawnSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Scopes, from smallest to largest validation set:
//   docs     -> documentation validation only (Markdown and the shared method: metodo/, metodo.config.json)
//   frontend -> frontend build (ESLint, audit) + Playwright (só no PR para a main)
//   backend  -> backend build (Checkstyle, Spotless) + unit + integration + Playwright (só no PR para a main)
//   full     -> every gate (CI, infrastructure, mixed frontend/backend or unrecognized changes)
const sha = /^[a-f0-9]{40}$/i

// Markdown is documentation anywhere except in application sources and CI workflows.
const isDocumentation = (path) =>
  /\.md$/i.test(path) &&
  !/^(frontend|backend)\/src\//.test(path) &&
  !path.startsWith('.github/workflows/')

export function areaOf(path, before, after) {
  const modes = [before, after].filter((mode) => mode !== '000000')
  if (isDocumentation(path)) return modes.every((mode) => mode === '100644') ? 'docs' : 'full'
  if (!modes.every((mode) => mode === '100644' || mode === '100755')) return 'full'
  if (path.startsWith('metodo/') || path === 'metodo.config.json') return 'docs'
  if (path.startsWith('frontend/')) return 'frontend'
  if (path.startsWith('backend/')) return 'backend'
  return 'full'
}

export function classifyRawDiff(raw) {
  if (!raw || !raw.endsWith('\0')) return 'full'
  const fields = raw.slice(0, -1).split('\0')
  if (fields.length % 2 !== 0) return 'full'
  const areas = new Set()
  for (let i = 0; i < fields.length; i += 2) {
    const header = /^:(\d{6}) (\d{6}) ([a-f0-9]{40}) ([a-f0-9]{40}) ([AMD])$/.exec(fields[i])
    if (!header) return 'full'
    const [, before, after, , , status] = header
    if (status === 'A' && before !== '000000') return 'full'
    if (status === 'D' && after !== '000000') return 'full'
    if (status === 'M' && (before === '000000' || after === '000000')) return 'full'
    areas.add(areaOf(fields[i + 1], before, after))
  }
  areas.delete('docs')
  if (areas.has('full') || areas.size > 1) return 'full'
  return areas.size === 1 ? [...areas][0] : 'docs'
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const base = process.env.CI_BASE_SHA
  const head = process.env.CI_SOURCE_SHA
  if (!sha.test(base ?? '') || !sha.test(head ?? '')) {
    console.error('Classification requires valid base and source revisions.')
    process.exitCode = 1
  } else {
    const diff = spawnSync('git', ['diff', '--raw', '-z', '--no-abbrev', '--no-renames',
      '--no-ext-diff', '--no-textconv', `${base}...${head}`, '--'], { encoding: 'utf8' })
    if (diff.error || diff.status !== 0) {
      console.error(`Unable to classify changes: ${diff.error?.message ?? diff.stderr.trim()}`)
      process.exitCode = 1
    } else {
      const scope = classifyRawDiff(diff.stdout)
      console.log(`Classification: ${scope}; base: ${base}; source: ${head}`)
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `scope=${scope}\n`)
    }
  }
}
