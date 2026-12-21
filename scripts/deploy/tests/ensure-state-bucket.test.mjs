import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runScript } from './fake-commands.mjs'

const aws = (headStatus) => ({
  aws: `case "$1 $2" in
  "sts get-caller-identity") echo 123456789012 ;;
  "s3api head-bucket") exit ${headStatus} ;;
esac`,
})

test('reports an existing state bucket', () => {
  const result = runScript('ensure-state-bucket.sh', [], aws(0))
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.output, /^bucket=oraculum-tfstate-123456789012$/m)
  assert.match(result.output, /^account=123456789012$/m)
  assert.match(result.output, /^created=false$/m)
  assert.doesNotMatch(result.calls, /create-bucket/)
})

test('creates a missing state bucket and reports it', () => {
  const result = runScript('ensure-state-bucket.sh', [], aws(1))
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.output, /^created=true$/m)
  assert.match(result.calls, /s3api create-bucket/)
})
