import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const require = createRequire(new URL('../../../frontend/package.json', import.meta.url))
const { parse } = require('yaml')
const workflow = async () => parse(await readFile(new URL('../../../.github/workflows/ci.yml', import.meta.url), 'utf8'))

test('pull requests, including documentation-only changes, trigger every required gate', async () => {
  const ci = await workflow()
  const trigger = ci.on.pull_request
  assert.ok(trigger !== undefined)
  assert.equal(trigger?.paths, undefined)
  assert.equal(trigger?.['paths-ignore'], undefined)
  assert.equal(trigger?.branches, undefined)
  assert.equal(trigger?.['branches-ignore'], undefined)
  assert.match(JSON.stringify(ci.jobs.frontend_build.steps), /ci-events\.test\.mjs/)
  assert.match(JSON.stringify(ci.jobs.frontend_build.steps), /check-results\.test\.mjs/)
  assert.match(JSON.stringify(ci.jobs.frontend_build.steps), /ci-isolation\.test\.mjs/)
  assert.match(JSON.stringify(ci.jobs.frontend_build.steps), /test-reports\.test\.mjs/)
  if (trigger?.types) {
    for (const action of ['opened', 'synchronize', 'reopened']) assert.ok(trigger.types.includes(action))
  }
  for (const job of ['frontend_build', 'backend_build', 'unit_tests', 'integration_tests',
    'playwright', 'eslint', 'checkstyle', 'spotless', 'results']) {
    assert.ok(ci.jobs[job], `Missing required PR job: ${job}`)
    if (job !== 'results') {
      assert.equal(ci.jobs[job].needs, undefined, `${job} must not depend on other gates`)
      const condition = ci.jobs[job].if
      assert.ok(condition === undefined || /^\s*(\$\{\{\s*)?github\.event_name\s*==\s*'pull_request'\s*(\}\})?\s*$/.test(condition),
        `${job} must run on every pull request`)
    }
  }
  assert.equal(ci.jobs.pending, undefined)
  assert.deepEqual(ci.jobs.results.needs, [
    'frontend_build', 'backend_build', 'unit_tests', 'integration_tests',
    'playwright', 'eslint', 'checkstyle', 'spotless',
  ])
  assert.match(JSON.stringify(ci.jobs.results), /always\(\)/)
})

test('develop pushes run builds and tests', async () => {
  const ci = await workflow()
  assert.deepEqual(ci.on.push.branches, ['develop'])
  assert.equal(ci.on.push.paths, undefined)
  assert.equal(ci.on.push['paths-ignore'], undefined)
  for (const job of ['frontend_build', 'backend_build', 'unit_tests', 'integration_tests', 'playwright']) {
    assert.ok(ci.jobs[job], `Missing develop job: ${job}`)
    assert.equal(ci.jobs[job].if, undefined, `${job} must run on develop`)
  }
})

test('results identify both PR source and tested revisions', async () => {
  const ci = await workflow()
  const results = ci.jobs.results
  assert.equal(results.env.CI_SOURCE_SHA, '${{ github.event.pull_request.head.sha }}')
  assert.equal(results.env.CI_TESTED_SHA, '${{ github.sha }}')
  assert.match(JSON.stringify(results.steps), /CI_SOURCE_SHA/)
  assert.match(JSON.stringify(results.steps), /CI_TESTED_SHA/)
  const upload = results.steps.find((step) => step.uses?.startsWith('actions/upload-artifact@'))
  assert.ok(upload)
  assert.equal(upload.if, 'always()')
  assert.equal(upload.with.path, 'ci-report.md')
})

test('test jobs publish sanitized reports even after test failures', async () => {
  const ci = await workflow()
  for (const job of ['unit_tests', 'integration_tests', 'playwright']) {
    const steps = ci.jobs[job].steps
    const summary = steps.find((step) => step.run?.includes('scripts/ci/test-reports.mjs'))
    assert.ok(summary, `${job} does not summarize reports`)
    assert.equal(summary.if, 'always()')
    const upload = steps.find((step) => step.uses?.startsWith('actions/upload-artifact@'))
    assert.ok(upload, `${job} does not publish its summary`)
    assert.equal(upload.if, 'always()')
    assert.equal(upload.with['if-no-files-found'], 'error')
  }
})
