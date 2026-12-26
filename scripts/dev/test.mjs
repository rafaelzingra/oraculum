#!/usr/bin/env node
// Roda os testes localmente com um banco descartável e remove esse banco ao sair.
//
//   node scripts/dev/test.mjs            backend (unit + integração) e Playwright
//   node scripts/dev/test.mjs backend    só os testes do backend
//   node scripts/dev/test.mjs e2e        só o Playwright, com o backend real pelo jar
//
// Argumentos depois de "--" vão para o comando de teste (mvnw ou playwright), por exemplo:
//   node scripts/dev/test.mjs backend -- -Dtest=QrCodeTest
//   node scripts/dev/test.mjs e2e -- tests/receipt-import.spec.ts
//
// Requer Docker, Java 21 e Node no host. Não conflita com o `docker compose up` de desenvolvimento:
// banco na porta 5433, backend na 8081 e Vite na 5174.
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const backend = join(root, 'backend')
const frontend = join(root, 'frontend')
const windows = process.platform === 'win32'
const separator = process.argv.indexOf('--')
const args = separator === -1 ? process.argv.slice(2) : process.argv.slice(2, separator)
const extra = separator === -1 ? [] : process.argv.slice(separator + 1)
const mode = args[0] ?? 'all'
if (!['all', 'backend', 'e2e'].includes(mode)) {
  console.error(`Modo desconhecido: ${mode}. Use all, backend ou e2e.`)
  process.exit(2)
}
if (mode === 'all' && extra.length > 0) {
  console.error('Argumentos extras só valem com backend ou e2e.')
  process.exit(2)
}

const backendPort = '8081'
const env = {
  ...process.env,
  DB_URL: 'jdbc:postgresql://localhost:5433/oraculum_test',
  DB_USERNAME: 'oraculum_test',
  DB_PASSWORD: 'oraculum_test',
  // Sem chave, os testes nunca chamam a IA (Feature 037).
  GEMINI_API_KEY: '',
  JWT_SECRET: 'local-test-secret-at-least-thirty-two-characters',
  SPRING_SECURITY_USER_PASSWORD: 'local-test-security-password',
  // Banco descartável também para o comando de migrations.
  FLYWAY_URL: 'jdbc:postgresql://localhost:5433/oraculum_test',
  FLYWAY_USER: 'oraculum_test',
  FLYWAY_PASSWORD: 'oraculum_test',
}
// No Windows, com o TEMP do usuário em caminho com espaço ou nome curto (C:\Users\NOME~1\...), o JDK não consegue
// conectar o socket de domínio Unix que o Selector usa ("Unable to establish loopback connection"), e o backend
// cai ao subir. Um diretório sem espaço dentro do projeto resolve para todas as JVMs filhas (mvnw, surefire, jar).
if (windows && /[\s~]/.test(tmpdir())) {
  const socketDir = join(backend, 'target', 'jdk-sockets')
  mkdirSync(socketDir, { recursive: true })
  env.JAVA_TOOL_OPTIONS = `${env.JAVA_TOOL_OPTIONS ?? ''} -Djdk.net.unixdomain.tmpdir=${socketDir.replaceAll('\\', '/')}`.trim()
}
const compose = ['compose', '--profile', 'test']
let server

function run(command, commandArgs, cwd) {
  console.log(`\n> ${command} ${commandArgs.join(' ')}`)
  // .cmd no Windows só roda via shell.
  const result = spawnSync(command, commandArgs, { cwd, env, stdio: 'inherit', shell: windows })
  return result.status ?? 1
}

function mvnw(mvnArgs) {
  return windows ? run(`"${join(backend, 'mvnw.cmd')}"`, ['-B', ...mvnArgs], backend) : run('sh', ['./mvnw', '-B', ...mvnArgs], backend)
}

function cleanup() {
  if (server && server.exitCode === null) server.kill()
  // Só o banco de teste: `down` derrubaria também o ambiente de desenvolvimento.
  spawnSync('docker', [...compose, 'rm', '--stop', '--force', 'postgresql-test'], { cwd: root, stdio: 'inherit' })
}

process.on('SIGINT', () => {
  cleanup()
  process.exit(130)
})

async function waitForHealth() {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    if (server.exitCode !== null) throw new Error('O backend parou antes de ficar saudável.')
    try {
      const response = await fetch(`http://127.0.0.1:${backendPort}/actuator/health`)
      if (response.ok && (await response.json()).status === 'UP') return
    } catch {
      // ainda subindo
    }
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
  throw new Error('O backend não ficou saudável em 180 segundos.')
}

async function e2e() {
  const status = mvnw(['-q', '-DskipTests', 'package'])
  if (status !== 0) return status
  const jar = readdirSync(join(backend, 'target')).find((name) => /^backend-.*\.jar$/.test(name))
  console.log(`\n> java -jar target/${jar} (porta ${backendPort})`)
  server = spawn('java', ['-jar', join('target', jar)], {
    cwd: backend, env: { ...env, SERVER_PORT: backendPort }, stdio: ['ignore', 'ignore', 'inherit'],
  })
  await waitForHealth()
  env.ORACULUM_BACKEND_URL = `http://127.0.0.1:${backendPort}`
  env.PLAYWRIGHT_PORT = '5174'
  return run('npx', ['playwright', 'test', ...extra], frontend)
}

let status = 1
try {
  status = run('docker', [...compose, 'up', '-d', '--wait', 'postgresql-test'], root)
  if (status === 0) status = mvnw(['-q', 'flyway:migrate'])
  if (status === 0 && mode !== 'e2e') status = mvnw(['test', ...extra])
  if (status === 0 && mode !== 'backend') status = await e2e()
} catch (error) {
  console.error(error.message)
  status = 1
} finally {
  cleanup()
}
process.exit(status)
