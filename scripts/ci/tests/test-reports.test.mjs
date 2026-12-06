import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const script = fileURLToPath(new URL('../test-reports.mjs', import.meta.url))
const env = { ...process.env, GITHUB_STEP_SUMMARY: '' }

for (const [format, source, contents] of [
  ['junit', 'TEST-example.xml', '<testsuite tests="3" failures="1" errors="0" skipped="0"><system-out>private-token</system-out></testsuite>'],
  ['playwright', 'playwright.json', JSON.stringify({ stats: { expected: 2, unexpected: 1, skipped: 0, flaky: 0 }, secret: 'private-token' })],
]) {
  test(`${format} summary publishes counts without raw test data`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'oraculum-report-'))
    const input = join(dir, source)
    const output = join(dir, 'summary.md')
    try {
      writeFileSync(input, contents)
      const path = format === 'junit' ? dir : input
      const result = spawnSync(process.execPath, [script, format, path, output], { encoding: 'utf8', env })
      assert.equal(result.status, 0, result.stderr)
      const summary = readFileSync(output, 'utf8')
      assert.match(summary, /3/)
      assert.match(summary, /1/)
      assert.doesNotMatch(summary, /private-token/)
    } finally {
      rmSync(input, { force: true })
      rmSync(output, { force: true })
      rmdirSync(dir)
    }
  })
}

test('missing test reports fail rather than appearing successful', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculum-report-'))
  try {
    const result = spawnSync(process.execPath, [script, 'junit', dir, join(dir, 'summary.md')], { encoding: 'utf8', env })
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /no.*report/i)
  } finally {
    rmdirSync(dir)
  }
})
