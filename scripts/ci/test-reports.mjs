import { appendFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [format, input, output] = process.argv.slice(2)
if (!input || !output || !['junit', 'playwright'].includes(format)) {
  throw new Error('Usage: test-reports.mjs <junit|playwright> <input> <output>')
}

let lines
if (format === 'junit') {
  const files = readdirSync(input).filter((file) => /^TEST-.*\.xml$/.test(file))
  if (files.length === 0) throw new Error('No JUnit reports found')
  const counts = { tests: 0, failures: 0, errors: 0, skipped: 0 }
  for (const file of files) {
    const root = readFileSync(join(input, file), 'utf8').match(/<testsuite\s[^>]*>/s)?.[0]
    if (!root) throw new Error(`Invalid JUnit report: ${file}`)
    for (const key of Object.keys(counts)) {
      const value = root.match(new RegExp(`\\b${key}="(\\d+)"`))?.[1]
      if (value === undefined) throw new Error(`Missing ${key} count in JUnit report: ${file}`)
      counts[key] += Number(value)
    }
  }
  lines = ['# JUnit test summary', ...Object.entries(counts).map(([key, count]) => `- ${key}: ${count}`)]
} else {
  const { stats } = JSON.parse(readFileSync(input, 'utf8'))
  const keys = ['expected', 'unexpected', 'skipped', 'flaky']
  if (!stats || keys.some((key) => !Number.isSafeInteger(stats[key]) || stats[key] < 0)) {
    throw new Error('Invalid Playwright report counts')
  }
  const total = keys.reduce((sum, key) => sum + stats[key], 0)
  lines = ['# Playwright test summary', `- total: ${total}`, ...keys.map((key) => `- ${key}: ${stats[key]}`)]
}

const report = `${lines.join('\n')}\n`
writeFileSync(output, report)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report)
