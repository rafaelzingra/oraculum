import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const script = fileURLToPath(new URL('../check-results.mjs', import.meta.url))
const jobs = [
  'frontend_build', 'backend_build', 'unit_tests', 'integration_tests',
  'playwright', 'eslint', 'checkstyle', 'spotless',
]
const successful = () => Object.fromEntries(jobs.map((job) => [job, { result: 'success' }]))

function run(event, results) {
  return spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: '', CI_REPORT_PATH: '', CI_EVENT_NAME: event, CI_JOB_RESULTS: JSON.stringify(results) },
  })
}

test('PR succeeds only when all required jobs succeed', () => {
  assert.equal(run('pull_request', successful()).status, 0)
  for (const result of ['failure', 'skipped', 'cancelled']) {
    const needs = successful()
    needs.eslint.result = result
    const execution = run('pull_request', needs)
    assert.notEqual(execution.status, 0)
    assert.match(execution.stdout + execution.stderr, new RegExp(`eslint.*${result}`))
  }
  const missing = successful()
  delete missing.spotless
  const execution = run('pull_request', missing)
  assert.notEqual(execution.status, 0)
  assert.match(execution.stdout + execution.stderr, /spotless.*missing/i)
})

test('develop requires builds and tests but not PR-only gates', () => {
  const needs = successful()
  for (const job of ['eslint', 'checkstyle', 'spotless']) needs[job].result = 'skipped'
  assert.equal(run('push', needs).status, 0)
  needs.playwright.result = 'failure'
  assert.notEqual(run('push', needs).status, 0)
})

test('unsupported events and malformed results fail explicitly', () => {
  assert.notEqual(run('schedule', successful()).status, 0)
  const execution = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: '', CI_REPORT_PATH: '', CI_EVENT_NAME: 'pull_request', CI_JOB_RESULTS: '{' },
  })
  assert.notEqual(execution.status, 0)
  assert.match(execution.stderr, /CI_JOB_RESULTS/)
})

test('writes a safe diagnostic report even when a required job fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculum-ci-report-'))
  const report = join(dir, 'report.md')
  const needs = successful()
  needs.eslint.result = 'failure'
  needs.eslint.outputs = { token: 'secret-that-must-not-appear' }
  try {
    const execution = spawnSync(process.execPath, [script], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: '',
        CI_EVENT_NAME: 'pull_request',
        CI_JOB_RESULTS: JSON.stringify(needs),
        CI_REPORT_PATH: report,
        CI_SOURCE_SHA: 'a'.repeat(40),
        CI_TESTED_SHA: 'b'.repeat(40),
      },
    })
    assert.notEqual(execution.status, 0)
    const content = readFileSync(report, 'utf8')
    assert.match(content, /eslint.*failure/)
    assert.match(content, new RegExp('a'.repeat(40)))
    assert.match(content, new RegExp('b'.repeat(40)))
    assert.doesNotMatch(content, /secret-that-must-not-appear/)
  } finally {
    rmSync(report, { force: true })
    rmdirSync(dir)
  }
})
