import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const require = createRequire(new URL('../../../frontend/package.json', import.meta.url))
const { parse } = require('yaml')
const workflow = async () => parse(await readFile(new URL('../../../.github/workflows/ci.yml', import.meta.url), 'utf8'))

test('integration and browser tests use isolated healthy services and test credentials', async () => {
  const ci = await workflow()
  for (const name of ['integration_tests', 'playwright']) {
    const job = ci.jobs[name]
    assert.match(job.services.postgres.options, /pg_isready/)
    assert.match(job.env.DB_URL, /localhost:5432\/oraculum_ci/)
    assert.match(job.env.JWT_SECRET, /^ci-/)
    assert.doesNotMatch(JSON.stringify(job), /\$\{\{\s*secrets\./)
  }
  const steps = ci.jobs.playwright.steps.map((step) => step.run ?? '').join('\n')
  assert.match(steps, /actuator\/health/)
  assert.match(steps, /proxy-check\.mjs/)
  assert.match(steps, /npm run test:e2e/)
})

test('CI never reuses a pre-existing frontend server', async () => {
  const config = await readFile(new URL('../../../frontend/playwright.config.ts', import.meta.url), 'utf8')
  assert.match(config, /reuseExistingServer:\s*!process\.env\.CI/)
  assert.match(config, /PLAYWRIGHT_PORT/)
  assert.match(config, /--strictPort/)
})

test('real member scenario rejects an unavailable backend before proceeding', async () => {
  const scenario = await readFile(new URL('../../../frontend/tests/family-members.spec.ts', import.meta.url), 'utf8')
  assert.match(scenario, /request\.get\('\/actuator\/health'\)/)
  assert.match(scenario, /expect\(response\.ok\(\), 'Backend and database must be available'\)\.toBe\(true\)/)
})
