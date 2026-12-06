import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const frontend = fileURLToPath(new URL('../../../frontend/', import.meta.url))
const backend = fileURLToPath(new URL('../../../backend/', import.meta.url))

function maven(...args) {
  if (process.platform === 'win32') {
    return spawnSync('docker', [
      'run', '--rm', '--mount', `type=bind,source=${backend},target=/workspace`,
      '--workdir', '/workspace', '--entrypoint', 'sh', 'oraculum-backend:latest',
      '-c', `mkdir /tmp/backend && cp -R src .mvn mvnw pom.xml checkstyle.xml /tmp/backend/ && find /tmp/backend/src -name '*.java' -exec sed -i 's/\\r$//' {} + && cd /tmp/backend && ./mvnw -q ${args.join(' ')}`,
    ], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
  }
  return spawnSync('./mvnw', ['-B', ...args], { cwd: backend, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
}

test('ESLint rejects invalid JavaScript and TypeScript files', () => {
  for (const [name, content, rule] of [
    ['invalid.mjs', 'unknownCiProbe()\n', /no-undef/],
    ['invalid.ts', 'const value: number = 1; debugger; console.log(value)\n', /no-debugger/],
  ]) {
    const result = spawnSync(process.execPath, [
      join(frontend, 'node_modules', 'eslint', 'bin', 'eslint.js'),
      '--config', join(frontend, 'eslint.config.js'), '--stdin', '--stdin-filename', name,
    ], { cwd: frontend, encoding: 'utf8', input: content })
    assert.notEqual(result.status, 0)
    assert.match(result.stdout + result.stderr, rule)
  }
})

for (const tool of ['checkstyle', 'spotless']) {
  test(`${tool} rejects an invalid Java test source`, async () => {
    const directory = await mkdtemp(join(backend, 'src', 'test', 'java', 'ci-probe-'))
    try {
      await writeFile(join(directory, 'CiValidationProbe.java'),
        'import java.util.*;\nclass CiValidationProbe { int a; }  \n')
      const result = maven(`${tool}:check`)
      assert.notEqual(result.status, 0)
      assert.match(result.stdout + result.stderr, /CiValidationProbe\.java/)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
}
