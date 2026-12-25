import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const require = createRequire(new URL('../../../frontend/package.json', import.meta.url))
const { parse } = require('yaml')
const workflow = async () => parse(await readFile(new URL('../../../.github/workflows/ci.yml', import.meta.url), 'utf8'))

test('pull requests classify changes before selecting the applicable gates', async () => {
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
  assert.ok(ci.jobs.classify)
  assert.ok(ci.jobs.documentation)
  assert.match(JSON.stringify(ci.jobs.classify.steps), /git show.*CI_BASE_SHA.*classify-changes\.mjs/)
  assert.match(ci.jobs.documentation.if, /needs\.classify\.outputs\.scope == 'docs'/)
  assert.match(JSON.stringify(ci.jobs.documentation.steps), /git diff --check/)
  for (const job of ['frontend_build', 'backend_build', 'unit_tests', 'integration_tests',
    'playwright', 'terraform_validate', 'deploy_scripts', 'results']) {
    assert.ok(ci.jobs[job], `Missing required PR job: ${job}`)
    if (job !== 'results') {
      assert.deepEqual(ci.jobs[job].needs, ['classify'])
      assert.match(ci.jobs[job].if, /needs\.classify\.result == 'success'/)
    }
  }
  for (const job of ['eslint', 'checkstyle', 'spotless']) assert.equal(ci.jobs[job], undefined)
  const scopes = (job) => JSON.parse(/fromJSON\('(.+?)'\)/.exec(ci.jobs[job].if)[1]).sort()
  assert.deepEqual(scopes('frontend_build'), ['frontend', 'full'])
  for (const job of ['backend_build', 'unit_tests', 'integration_tests']) assert.deepEqual(scopes(job), ['backend', 'full'])
  assert.deepEqual(scopes('playwright'), ['backend', 'frontend', 'full'])
  assert.match(ci.jobs.playwright.if, /github\.event_name == 'pull_request' && github\.base_ref == 'main'/)
  assert.match(JSON.stringify(ci.jobs.results.env), /CI_BASE_REF.*github\.base_ref/)
  assert.deepEqual(scopes('terraform_validate'), ['full'])
  assert.deepEqual(scopes('deploy_scripts'), ['full'])
  const deploy = JSON.stringify(ci.jobs.deploy_scripts.steps)
  for (const gate of ['bash -n', 'shellcheck', 'actionlint', 'scripts/deploy/tests']) assert.match(deploy, new RegExp(gate))
  const frontend = JSON.stringify(ci.jobs.frontend_build.steps)
  assert.match(frontend, /npm run build/)
  assert.match(frontend, /npm run lint:eslint/)
  assert.match(frontend, /npm audit --omit=dev --audit-level=high/)
  const backend = JSON.stringify(ci.jobs.backend_build.steps)
  for (const goal of ['spotless:check', 'checkstyle:check', 'package']) assert.match(backend, new RegExp(goal))
  assert.equal(ci.jobs.pending, undefined)
  assert.deepEqual(ci.jobs.results.needs, [
    'classify', 'documentation', 'frontend_build', 'backend_build', 'unit_tests', 'integration_tests',
    'playwright', 'terraform_validate', 'deploy_scripts',
  ])
  assert.match(JSON.stringify(ci.jobs.results), /always\(\)/)
})

test('develop pushes are classified and run builds and tests', async () => {
  const ci = await workflow()
  assert.deepEqual(ci.on.push.branches, ['develop'])
  const classify = JSON.stringify(ci.jobs.classify)
  assert.match(classify, /github\.event\.before/)
  for (const step of ci.jobs.classify.steps) assert.equal(step.if, undefined)
  assert.doesNotMatch(ci.jobs.documentation.if, /pull_request/)
  assert.equal(ci.on.push.paths, undefined)
  assert.equal(ci.on.push['paths-ignore'], undefined)
  for (const job of ['frontend_build', 'backend_build', 'unit_tests', 'integration_tests', 'playwright', 'terraform_validate', 'deploy_scripts']) {
    assert.ok(ci.jobs[job], `Missing develop job: ${job}`)
    assert.match(ci.jobs[job].if, /needs\.classify\.outputs\.scope/)
  }
})

test('classification selects the smallest safe validation set for the changed areas', async () => {
  const { classifyRawDiff } = await import('../classify-changes.mjs')
  const record = (status, path, oldMode = '100644', newMode = '100644') =>
    `:${oldMode} ${newMode} ${'a'.repeat(40)} ${'b'.repeat(40)} ${status}\0${path}\0`
  for (const raw of [
    record('M', 'docs/guide.md'),
    record('A', 'specs/007/spec.md', '000000'),
    record('D', 'README.md', '100644', '000000'),
    record('M', 'frontend/README.md'),
    record('M', 'unknown.md'),
    record('M', '.github/copilot-instructions.md'),
    record('M', '.github/skills/speckit-implement/SKILL.md'),
    record('M', '.specify/memory/constitution.md'),
    record('M', 'metodo/VERSAO'),
    record('A', 'metodo/scripts/comum.mjs', '000000'),
    record('M', 'metodo.config.json'),
  ]) assert.equal(classifyRawDiff(raw), 'docs', JSON.stringify(raw))
  for (const raw of [
    record('M', 'frontend/src/app.ts'),
    record('M', 'frontend/package-lock.json') + record('M', 'docs/guide.md'),
    record('A', 'frontend/tests/new.spec.ts', '000000'),
    record('M', 'frontend/src/notes.md'),
  ]) assert.equal(classifyRawDiff(raw), 'frontend', JSON.stringify(raw))
  for (const raw of [
    record('M', 'backend/pom.xml'),
    record('M', 'backend/mvnw', '100755', '100755'),
    record('A', 'backend/src/New.java', '000000') + record('M', 'specs/007/spec.md'),
  ]) assert.equal(classifyRawDiff(raw), 'backend', JSON.stringify(raw))
  for (const raw of [
    '',
    record('M', 'frontend/src/app.ts') + record('M', 'backend/pom.xml'),
    record('M', '.github/workflows/ci.yml'),
    record('M', '.github/workflows/notes.md'),
    record('M', '.github/dependabot.yml'),
    record('M', 'scripts/ci/classify-changes.mjs'),
    record('M', 'compose.yaml'),
    record('M', '.specify/scripts/powershell/common.ps1'),
    record('M', 'metodo/VERSAO') + record('M', 'compose.yaml'),
    record('M', 'metodo/link', '100644', '120000'),
    record('M', 'docs/link.md', '100644', '120000'),
    record('M', 'docs/module.md', '100644', '160000'),
    record('M', 'docs/executable.md', '100644', '100755'),
    record('M', 'frontend/link', '100644', '120000'),
    record('T', 'docs/type.md'),
    record('M', 'docs/guide.md').slice(0, -1),
    record('D', 'frontend/src/app.ts', '100644', '000000') + record('A', 'backend/src/App.java', '000000'),
    record('D', 'scripts/x.mjs', '100644', '000000') + record('A', 'docs/x.md', '000000'),
  ]) assert.equal(classifyRawDiff(raw), 'full', JSON.stringify(raw))
})

test('classification uses the complete Git diff and fails when revisions cannot be read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculum-ci-classification-'))
  const script = fileURLToPath(new URL('../classify-changes.mjs', import.meta.url))
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: dir, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout.trim()
  }
  const classify = (base, head) => {
    const output = join(dir, 'output')
    writeFileSync(output, '')
    const result = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, CI_BASE_SHA: base, CI_SOURCE_SHA: head, GITHUB_OUTPUT: output },
    })
    return { ...result, output: readFileSync(output, 'utf8') }
  }
  try {
    git('init', '-q')
    git('config', 'user.name', 'CI test')
    git('config', 'user.email', 'ci-test@example.invalid')
    mkdirSync(join(dir, 'docs'))
    mkdirSync(join(dir, 'src'))
    writeFileSync(join(dir, 'docs', 'guide.md'), 'before\n')
    writeFileSync(join(dir, 'src', 'app.js'), 'before\n')
    git('add', '.')
    git('commit', '-qm', 'base')
    const base = git('rev-parse', 'HEAD')
    writeFileSync(join(dir, 'docs', 'guide.md'), 'after\n')
    git('add', 'docs/guide.md')
    git('commit', '-qm', 'documentation')
    const docs = git('rev-parse', 'HEAD')
    assert.match(classify(base, docs).output, /^scope=docs\n$/)
    writeFileSync(join(dir, 'src', 'app.js'), 'after\n')
    git('add', 'src/app.js')
    git('commit', '-qm', 'code')
    const mixed = git('rev-parse', 'HEAD')
    assert.match(classify(base, mixed).output, /^scope=full\n$/)
    git('mv', 'src/app.js', 'docs/app.md')
    git('commit', '-qm', 'move code into documentation')
    assert.match(classify(base, git('rev-parse', 'HEAD')).output, /^scope=full\n$/)
    const invalid = classify(base, 'f'.repeat(40))
    assert.notEqual(invalid.status, 0)
    assert.equal(invalid.output, '')
    assert.match(invalid.stderr, /Unable to classify/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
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
