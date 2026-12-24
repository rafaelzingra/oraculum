import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runScript } from './fake-commands.mjs'

const configuration = ({ code = 'code-a', password = 'segredo', memory = 1024, variables } = {}) => JSON.stringify({
  CodeSha256: code,
  Config: { Environment: { Variables: variables ?? { DB_PASSWORD: password, DB_USERNAME: 'user' } }, MemorySize: memory },
})

function publish(latest, live) {
  return runScript('publish-config.sh', ['oraculum-backend'], {
    aws: `case "$*" in
  *get-function-configuration*--qualifier\\ live*) printf '%s' "$LIVE_JSON" ;;
  *get-function-configuration*) printf '%s' "$LATEST_JSON" ;;
  *publish-version*) echo 7 ;;
esac`,
  }, { LATEST_JSON: latest, LIVE_JSON: live })
}

test('does not publish when the configuration is the same, even with another key order or code', () => {
  const reordered = configuration({ code: 'code-b', variables: { DB_USERNAME: 'user', DB_PASSWORD: 'segredo' } })
  const result = publish(configuration(), reordered)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout.trim(), 'sem mudança')
  assert.doesNotMatch(result.calls, /publish-version|update-alias/)
})

test('publishes and moves the alias when only the configuration changed', () => {
  for (const latest of [configuration({ password: 'segredo-novo' }), configuration({ memory: 2048 })]) {
    const result = publish(latest, configuration())
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout.trim(), 'versão 7 publicada')
    assert.match(result.calls, /wait function-updated[\s\S]*publish-version[\s\S]*wait published-version-active[\s\S]*update-alias .*--name live --function-version 7/)
    assert.doesNotMatch(result.stdout + result.stderr, /segredo/)
  }
})

test('does not move the alias when the latest code is not the one in production', () => {
  const result = publish(configuration({ code: 'code-b', password: 'segredo-novo' }), configuration())
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout.trim(), 'configuração pendente: rode o Deploy app')
  assert.match(result.stderr, /::warning::/)
  assert.doesNotMatch(result.calls, /publish-version|update-alias/)
  assert.doesNotMatch(result.stdout + result.stderr, /segredo/)
})
