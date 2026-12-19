import { appendFileSync, writeFileSync } from 'node:fs'

// ESLint and the npm audit run inside frontend_build; Checkstyle and Spotless inside backend_build.
const fullJobs = ['frontend_build', 'backend_build', 'unit_tests', 'integration_tests', 'playwright', 'terraform_validate', 'deploy_scripts']
const requiredByScope = {
  docs: ['documentation'],
  frontend: ['frontend_build', 'playwright'],
  backend: ['backend_build', 'unit_tests', 'integration_tests', 'playwright'],
  full: fullJobs,
}
const event = process.env.CI_EVENT_NAME
const scope = process.env.CI_SCOPE
// Playwright só roda no PR para a main; nos PRs e pushes da develop ele fica de fora (e precisa ficar skipped).
const playwrightRuns = event === 'pull_request' && process.env.CI_BASE_REF === 'main'

if (event !== 'pull_request' && event !== 'push') {
  console.error(`Unsupported CI_EVENT_NAME: ${event}`)
  process.exit(1)
}

if (!Object.hasOwn(requiredByScope, scope ?? '')) {
  console.error(`Invalid CI_SCOPE for ${event}: ${scope}`)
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

lines.push(`Classification: ${scope}`, '')
const required = ['classify', ...requiredByScope[scope].filter((job) => playwrightRuns || job !== 'playwright')]
const optional = ['documentation', ...fullJobs].filter((job) => !required.includes(job))
for (const job of [...required, ...optional]) {
  const rawResult = results[job]?.result
  const result = rawResult == null ? 'missing' : allowedResults.has(rawResult) ? rawResult : 'invalid'
  const display = !required.includes(job) && result === 'skipped' ? 'not applicable' : result
  console.log(`${job}: ${display}`)
  lines.push(`- ${job}: ${display}`)
  if ((required.includes(job) && result !== 'success') ||
      (!required.includes(job) && result !== 'skipped' && result !== 'success')) process.exitCode = 1
}

const report = `${lines.join('\n')}\n`
if (process.env.CI_REPORT_PATH) writeFileSync(process.env.CI_REPORT_PATH, report)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report)
