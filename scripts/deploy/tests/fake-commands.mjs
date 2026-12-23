// Comandos falsos no PATH para testar os scripts sem AWS nem Terraform.
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// commands: { nome: corpo em bash }. Cada chamada vira uma linha "nome args" em calls.
export function runScript(script, args, commands, env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'deploy-'))
  try {
    for (const [name, body] of Object.entries(commands)) {
      writeFileSync(join(dir, name), `#!/usr/bin/env bash\necho "${name} $*" >> "$FAKE_DIR/calls"\n${body}\n`)
      chmodSync(join(dir, name), 0o755)
    }
    const output = join(dir, 'github-output')
    const result = spawnSync('bash', [fileURLToPath(new URL(`../${script}`, import.meta.url)), ...args], {
      encoding: 'utf8',
      env: {
        PATH: `${dir}${delimiter}${process.env.PATH}`,
        FAKE_DIR: dir.replaceAll('\\', '/'),
        GITHUB_OUTPUT: output.replaceAll('\\', '/'),
        ...env,
      },
    })
    const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '')
    return { status: result.status, stdout: result.stdout, stderr: result.stderr, calls: read(join(dir, 'calls')), output: read(output) }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
