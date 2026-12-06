import { appendFileSync, writeFileSync } from 'node:fs'

const commonJobs = ['frontend_build', 'backend_build', 'unit_tests', 'integration_tests', 'playwright']
const prJobs = [...commonJobs, 'eslint', 'checkstyle', 'spotless']
const event = process.env.CI_EVENT_NAME

if (event !== 'pull_request' && event !== 'push') {
  console.error(`Unsupported CI_EVENT_NAME: ${event}`)
  process.exit(1)
}

let results
try {
  results = JSON.parse(process.env.CI_JOB_RESULTS)
} catch (error) {
  console.error(`Invalid CI_JOB_RESULTS: ${error.message}`)
  process.exit(1)
}

if (!results || typeof results !== 'object' || Array.isArray(results)) {
  console.error('CI_JOB_RESULTS must be an object')
  process.exit(1)
}

const allowedResults = new Set(['success', 'failure', 'cancelled', 'skipped'])
const lines = ['# CI validation results', '', 'See each job log for diagnostic details.', '']
for (const [label, sha] of [
  ['Tested revision', process.env.CI_TESTED_SHA],
  ['PR source revision', process.env.CI_SOURCE_SHA],
]) {
  if (sha && /^[a-f0-9]{40}$/i.test(sha)) lines.push(`${label}: ${sha}`)
}
lines.push('')

for (const job of event === 'pull_request' ? prJobs : commonJobs) {
  const rawResult = results[job]?.result
  const result = rawResult == null ? 'missing' : allowedResults.has(rawResult) ? rawResult : 'invalid'
  console.log(`${job}: ${result}`)
  lines.push(`- ${job}: ${result}`)
  if (result !== 'success') process.exitCode = 1
}

const report = `${lines.join('\n')}\n`
if (process.env.CI_REPORT_PATH) writeFileSync(process.env.CI_REPORT_PATH, report)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report)
