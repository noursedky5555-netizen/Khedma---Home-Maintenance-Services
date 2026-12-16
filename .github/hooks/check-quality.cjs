const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const dotenv = require('dotenv')

const root = path.resolve(__dirname, '..', '..')

function emit(output) {
  process.stdout.write(JSON.stringify(output))
}

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  const envPath = path.join(root, 'server', '.env')
  if (!fs.existsSync(envPath)) return ''
  return dotenv.parse(fs.readFileSync(envPath)).DATABASE_URL || ''
}

function isLoopbackDatabase(databaseUrl) {
  try {
    const hostname = new URL(databaseUrl).hostname.replace(/^\[|\]$/g, '').toLowerCase()
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1'
  } catch {
    return false
  }
}

function run(command, args) {
  const isWindows = process.platform === 'win32'
  const executable = isWindows ? process.env.ComSpec || 'cmd.exe' : command
  const executableArgs = isWindows
    ? ['/d', '/s', '/c', [command, ...args].join(' ')]
    : args
  const result = spawnSync(executable, executableArgs, {
    cwd: root,
    env: process.env,
    shell: false,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  })

  if (result.stdout) process.stderr.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  if (result.error) {
    process.stderr.write(`${result.error.message}\n`)
    return false
  }
  return result.status === 0
}

function main() {
  try {
    const checks = [
      ['lint', ['run', 'lint']],
      ['frontend build', ['run', 'build']],
      ['API build', ['run', 'api:build']],
    ]

    for (const [label, args] of checks) {
      process.stderr.write(`\nQuality gate: ${label}\n`)
      if (!run('npm', args)) {
        emit({
          decision: 'block',
          reason: `The ${label} quality gate failed. Fix the reported issues, rerun the check, and only then finish the task.`,
        })
        return
      }
    }

    if (!isLoopbackDatabase(readDatabaseUrl())) {
      emit({
        decision: 'block',
        reason: 'API integration tests were not run because a loopback PostgreSQL URL could not be confirmed. Configure the existing server DATABASE_URL for a dedicated local/test database, then rerun npm run api:test. Never use production or a tunnel to production.',
      })
      return
    }

    process.stderr.write('\nQuality gate: API integration tests (loopback database)\n')
    if (!run('npm', ['run', 'api:test'])) {
      emit({
        decision: 'block',
        reason: 'The API integration tests failed. Inspect the test output, fix the regression, and rerun npm run api:test against the local/test database.',
      })
      return
    }

    emit({ decision: 'allow' })
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    emit({
      decision: 'block',
      reason: 'A quality-gate hook failed unexpectedly. Inspect the hook output and run the documented checks manually before completing.',
    })
  }
}

main()
