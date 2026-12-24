import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runScript } from './fake-commands.mjs'

const fakes = ({ init = 'exit 0', output = 'printf "value-of-$4"' } = {}) => ({
  aws: 'echo 123456789012',
  terraform: `case "$2" in
  init) ${init} ;;
  output) ${output} ;;
esac`,
})

test('writes the eight outputs after an init on the account state bucket', () => {
  const result = runScript('read-outputs.sh', [], fakes())
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.calls, /init -input=false -backend-config=bucket=oraculum-tfstate-123456789012/)
  assert.doesNotMatch(result.calls, /apply|create-bucket/)
  assert.deepEqual(result.output.trim().split('\n'), [
    'cloudfront_domain=value-of-cloudfront_domain',
    'distribution_id=value-of-cloudfront_distribution_id',
    'frontend_bucket=value-of-frontend_bucket',
    'function_name=value-of-lambda_function_name',
    'function_url=value-of-function_url',
    'sefaz_function=value-of-sefaz_fetch_function_name',
    'backup_role_arn=value-of-backup_role_arn',
    'backup_bucket=value-of-backup_bucket',
  ])
})

test('fails and points to Deploy infra when an output is missing, empty or a warning', () => {
  for (const output of ['exit 1', 'printf ""', 'echo "Warning: No outputs found"']) {
    const result = runScript('read-outputs.sh', [], fakes({ output }))
    assert.notEqual(result.status, 0, output)
    assert.match(result.stderr, /rode o Deploy infra/)
    assert.equal(result.output, '')
  }
})

test('fails and points to Deploy infra when init fails', () => {
  const result = runScript('read-outputs.sh', [], fakes({ init: 'exit 1' }))
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /rode o Deploy infra/)
  assert.doesNotMatch(result.calls, /terraform .* output/)
})
