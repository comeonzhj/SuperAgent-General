/**
 * Stand-ins for POSIX shell pieces that the tests of this project use on every platform.
 * A stand-in CLI runs the same JavaScript through Node.js everywhere: POSIX gets an extensionless
 * shell launcher, and Windows a batch file, because neither can start an extensionless script there.
 */
import { exec, execFile, type ExecFileOptions, type ExecOptions } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const execAsync = promisify(exec)
type Output = Promise<{ stdout: string; stderr: string }>

/** True on the platform whose shell is cmd.exe rather than a POSIX shell. */
export const windows = process.platform === 'win32'

/** Quotes one argument for cmd.exe, which splits on whitespace and takes `""` for a literal quote. */
const cmdArgument = (value: string): string => /[\s"]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value

/** Writes a stand-in CLI whose body is a JavaScript module, and returns the path to run it by. */
export function cli(file: string, source: string): string {
  writeFileSync(`${file}.mjs`, source)
  if (windows) {
    writeFileSync(`${file}.cmd`, `@echo off\r\n"${process.execPath}" "%~dp0${basename(file)}.mjs" %*\r\n`)
    return `${file}.cmd`
  }
  writeFileSync(file, `#!/bin/sh\nexec '${process.execPath}' '${file}.mjs' "$@"\n`, { mode: 0o755 })
  return file
}

/** Runs a written CLI as a shell would: Windows starts a batch file through cmd.exe, POSIX runs the script itself. */
export function run(file: string, args: readonly string[], options: ExecFileOptions = {}): Output {
  // One command string keeps cmd.exe's quoting here; passing arguments with `shell: true` makes Node warn (DEP0190).
  if (windows && /\.(cmd|bat)$/i.test(file)) return execAsync([file, ...args].map(cmdArgument).join(' '), options as ExecOptions) as Output
  return execFileAsync(file, args, options) as Output
}

/** Runs a command by name as a worker's shell would, which is how a shim on PATH is reached. */
export function runNamed(name: string, args: readonly string[], options: ExecFileOptions = {}): Output {
  return windows ? execFileAsync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', name, ...args], options) as Output : execFileAsync(name, args, options) as Output
}
