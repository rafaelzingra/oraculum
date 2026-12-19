import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const script = fileURLToPath(new URL('../check-results.mjs', import.meta.url))
const jobs = ['frontend_build', 'backend_build', 'unit_tests', 'integration_tests', 'playwright', 'terraform_validate', 'deploy_scripts']
const successful = () => ({
  classify: { result: 'success' },
  documentation: { result: 'skipped' },
  ...Object.fromEntries(jobs.map((job) => [job, { result: 'success' }])),
})

function run(event, results, scope = 'full', baseRef = event === 'pull_request' ? 'main' : '') {
  return spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: '', CI_REPORT_PATH: '', CI_EVENT_NAME: event, CI_SCOPE: scope, CI_BASE_REF: baseRef, CI_JOB_RESULTS: JSON.stringify(results) },
  })
}

const withoutPlaywright = (needs) => ({ ...needs, playwright: { result: 'skipped' } })

test('PR succeeds only when all required jobs succeed', () => {
  assert.equal(run('pull_request', successful()).status, 0)
  for (const result of ['failure', 'skipped', 'cancelled']) {
    const needs = successful()
    needs.frontend_build.result = result
    const execution = run('pull_request', needs)
    assert.notEqual(execution.status, 0)
    assert.match(execution.stdout + execution.stderr, new RegExp(`frontend_build.*${result}`))
  }
  const missing = successful()
  delete missing.backend_build
  const execution = run('pull_request', missing)
  assert.notEqual(execution.status, 0)
  assert.match(execution.stdout + execution.stderr, /backend_build.*missing/i)
})

test('documentation-only PRs require their own validation and label skipped gates as not applicable', () => {
  const needs = successful()
  for (const job of jobs) needs[job].result = 'skipped'
  needs.documentation.result = 'success'
  const execution = run('pull_request', needs, 'docs')
  assert.equal(execution.status, 0)
  assert.match(execution.stdout, /frontend_build.*not applicable/i)
  for (const result of ['failure', 'skipped', 'cancelled']) {
    needs.documentation.result = result
    assert.notEqual(run('pull_request', needs, 'docs').status, 0)
  }
  delete needs.documentation
  assert.notEqual(run('pull_request', needs, 'docs').status, 0)
})

test('missing or failed classification cannot approve reduced validation', () => {
  const needs = successful()
  for (const job of jobs) needs[job].result = 'skipped'
  needs.documentation.result = 'success'
  for (const result of ['failure', 'skipped', 'cancelled']) {
    needs.classify.result = result
    assert.notEqual(run('pull_request', needs, 'docs').status, 0)
  }
  needs.classify.result = 'success'
  assert.notEqual(run('pull_request', needs, '').status, 0)
  assert.notEqual(run('pull_request', needs, 'unknown').status, 0)
  assert.notEqual(run('pull_request', needs, 'constructor').status, 0)
  const full = successful()
  full.classify.result = 'failure'
  assert.notEqual(run('pull_request', full, 'full').status, 0)
})

test('Playwright is required only on pull requests to main', () => {
  assert.equal(run('pull_request', successful(), 'full', 'main').status, 0)
  assert.notEqual(run('pull_request', withoutPlaywright(successful()), 'full', 'main').status, 0)
  assert.equal(run('pull_request', withoutPlaywright(successful()), 'full', 'develop').status, 0)
  assert.equal(run('push', withoutPlaywright(successful())).status, 0)
  const failed = successful()
  failed.playwright.result = 'failure'
  assert.notEqual(run('pull_request', failed, 'full', 'develop').status, 0)
})

test('develop requires the full gates, or only documentation validation for documentation pushes', () => {
  const needs = withoutPlaywright(successful())
  assert.equal(run('push', needs).status, 0)
  needs.unit_tests = { result: 'failure' }
  assert.notEqual(run('push', needs).status, 0)
  const docs = successful()
  for (const job of jobs) docs[job].result = 'skipped'
  docs.documentation.result = 'success'
  assert.equal(run('push', docs, 'docs').status, 0)
  docs.documentation.result = 'skipped'
  assert.notEqual(run('push', docs, 'docs').status, 0)
})

test('area scopes require only their gates and reject unexpected failures', () => {
  const area = (scope, required) => {
    const needs = successful()
    for (const job of jobs) needs[job].result = required.includes(job) ? 'success' : 'skipped'
    assert.equal(run('pull_request', needs, scope).status, 0, scope)
    assert.equal(run('push', withoutPlaywright(needs), scope).status, 0, scope)
    assert.equal(run('pull_request', withoutPlaywright(needs), scope, 'develop').status, 0, scope)
    for (const job of required) {
      const failed = structuredClone(needs)
      failed[job].result = 'skipped'
      assert.notEqual(run('pull_request', failed, scope).status, 0, `${scope} without ${job}`)
    }
    const other = jobs.find((job) => !required.includes(job))
    if (other) {
      const unexpected = structuredClone(needs)
      unexpected[other].result = 'failure'
      assert.notEqual(run('pull_request', unexpected, scope).status, 0, `${scope} with failed ${other}`)
    }
  }
  area('frontend', ['frontend_build', 'playwright'])
  area('backend', ['backend_build', 'unit_tests', 'integration_tests', 'playwright'])
})

test('unsupported events and malformed results fail explicitly', () => {
  assert.notEqual(run('schedule', successful()).status, 0)
  const execution = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: '', CI_REPORT_PATH: '', CI_EVENT_NAME: 'pull_request', CI_SCOPE: 'full', CI_JOB_RESULTS: '{' },
  })
  assert.notEqual(execution.status, 0)
  assert.match(execution.stderr, /CI_JOB_RESULTS/)
})

test('writes a safe diagnostic report even when a required job fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculum-ci-report-'))
  const report = join(dir, 'report.md')
  const needs = successful()
  needs.frontend_build.result = 'failure'
  needs.frontend_build.outputs = { token: 'secret-that-must-not-appear' }
  try {
    const execution = spawnSync(process.execPath, [script], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: '',
        CI_EVENT_NAME: 'pull_request',
        CI_SCOPE: 'full',
        CI_JOB_RESULTS: JSON.stringify(needs),
        CI_REPORT_PATH: report,
        CI_SOURCE_SHA: 'a'.repeat(40),
        CI_TESTED_SHA: 'b'.repeat(40),
      },
    })
    assert.notEqual(execution.status, 0)
    const content = readFileSync(report, 'utf8')
    assert.match(content, /frontend_build.*failure/)
    assert.match(content, new RegExp('a'.repeat(40)))
    assert.match(content, new RegExp('b'.repeat(40)))
    assert.doesNotMatch(content, /secret-that-must-not-appear/)
  } finally {
    rmSync(report, { force: true })
    rmdirSync(dir)
  }
})
