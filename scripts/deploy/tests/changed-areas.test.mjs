import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, test } from 'node:test'

const script = fileURLToPath(new URL('../changed-areas.sh', import.meta.url))
const repo = mkdtempSync(join(tmpdir(), 'areas-'))
after(() => rmSync(repo, { recursive: true, force: true }))

const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args],
  { cwd: repo, encoding: 'utf8' }).trim()

function commit(...files) {
  for (const file of files) {
    mkdirSync(dirname(join(repo, file)), { recursive: true })
    writeFileSync(join(repo, file), `${Math.random()}\n`)
  }
  git('add', '-A')
  git('commit', '-qm', 'change')
  return git('rev-parse', 'HEAD')
}

git('init', '-q')
const start = commit('README.md')

function areas(before, sha) {
  const output = join(repo, '.git', 'github-output')
  writeFileSync(output, '')
  const result = spawnSync('bash', [script, before, sha],
    { cwd: repo, encoding: 'utf8', env: { PATH: process.env.PATH, GITHUB_OUTPUT: output.replaceAll('\\', '/') } })
  assert.equal(result.status, 0, result.stderr)
  return readFileSync(output, 'utf8').trim().split('\n')
}

test('detects each area from the changed files', () => {
  for (const [files, infra, app] of [
    [['infra/lambda.tf'], true, false],
    [['backend/pom.xml'], false, true],
    [['frontend/src/a.ts'], false, true],
    [['infra/cdn.tf', 'backend/pom.xml'], true, true],
    [['docs/a.md', 'scripts/deploy/a.sh', '.github/workflows/a.yml'], false, false],
  ]) {
    const before = git('rev-parse', 'HEAD')
    const sha = commit(...files)
    assert.deepEqual(areas(before, sha), [`infra=${infra}`, `app=${app}`], files.join(' '))
  }
})

test('counts a file moved out of an area', () => {
  const before = commit('infra/old.tf')
  git('mv', 'infra/old.tf', 'old.tf')
  assert.deepEqual(areas(before, commit()), ['infra=true', 'app=false'])
})

test('publishes both areas when before is zeros or unknown', () => {
  for (const before of ['0'.repeat(40), 'f'.repeat(40)]) {
    assert.deepEqual(areas(before, start), ['infra=true', 'app=true'])
  }
})
