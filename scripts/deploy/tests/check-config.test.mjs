import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const script = fileURLToPath(new URL('../check-config.sh', import.meta.url))
const names = ['AWS_DEPLOY_ROLE_ARN', 'AWS_REGION', 'NEON_POOLER_URL', 'NEON_DIRECT_JDBC_URL',
  'NEON_USER', 'NEON_PASSWORD', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GEMINI_API_KEY', 'ALLOWED_EMAILS']
const appNames = ['AWS_DEPLOY_ROLE_ARN', 'AWS_REGION', 'NEON_DIRECT_JDBC_URL', 'NEON_USER', 'NEON_PASSWORD']
const infraNames = names.filter((name) => name !== 'NEON_DIRECT_JDBC_URL')
const complete = () => Object.fromEntries(names.map((name) => [name, `value-of-${name}`]))

function run(env, mode = 'infra') {
  return spawnSync('bash', [script, ...(mode ? [mode] : [])], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } })
}

const only = (list) => Object.fromEntries(list.map((name) => [name, `value-of-${name}`]))

test('passes on main with exactly what each mode requires', () => {
  for (const [mode, list] of [['infra', infraNames], ['app', appNames]]) {
    const result = run({ GITHUB_REF: 'refs/heads/main', ...only(list) }, mode)
    assert.equal(result.status, 0, `${mode}: ${result.stderr}`)
  }
})

test('requires every name of each mode', () => {
  for (const [mode, list] of [['infra', infraNames], ['app', appNames]]) {
    for (const name of list) {
      const env = only(list)
      delete env[name]
      const result = run({ GITHUB_REF: 'refs/heads/main', ...env }, mode)
      assert.notEqual(result.status, 0, `${mode} sem ${name}`)
      assert.match(result.stderr, new RegExp(name))
    }
  }
})

test('fails without a valid mode', () => {
  for (const mode of ['', 'tudo']) {
    const result = run({ GITHUB_REF: 'refs/heads/main', ...complete() }, mode)
    assert.notEqual(result.status, 0, mode)
    assert.match(result.stderr, /infra\|app/)
  }
})

test('fails outside main', () => {
  for (const mode of ['infra', 'app']) {
    const result = run({ GITHUB_REF: 'refs/heads/feat/x', ...complete() }, mode)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /main/)
  }
})

test('lists only the missing names and never prints values', () => {
  const env = complete()
  delete env.GEMINI_API_KEY
  env.NEON_PASSWORD = ''
  const result = run({ GITHUB_REF: 'refs/heads/main', ...env })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /GEMINI_API_KEY/)
  assert.match(result.stderr, /NEON_PASSWORD/)
  assert.doesNotMatch(result.stderr, /AWS_REGION|NEON_USER/)
  assert.doesNotMatch(result.stdout + result.stderr, /value-of-/)
})
