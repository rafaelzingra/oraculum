import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const script = fileURLToPath(new URL('../check-config.sh', import.meta.url))
const names = ['AWS_DEPLOY_ROLE_ARN', 'AWS_REGION', 'NEON_POOLER_URL', 'NEON_DIRECT_JDBC_URL',
  'NEON_USER', 'NEON_PASSWORD', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GEMINI_API_KEY', 'ALLOWED_EMAILS']
const complete = () => Object.fromEntries(names.map((name) => [name, `value-of-${name}`]))

function run(env) {
  return spawnSync('bash', [script], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } })
}

test('passes on main with every secret and variable present', () => {
  const result = run({ GITHUB_REF: 'refs/heads/main', ...complete() })
  assert.equal(result.status, 0, result.stderr)
})

test('fails outside main', () => {
  const result = run({ GITHUB_REF: 'refs/heads/feat/x', ...complete() })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /main/)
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
