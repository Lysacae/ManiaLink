import { app } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

function candidateDirs(): string[] {
  const dirs: string[] = []
  if (app.isPackaged) {
    dirs.push(join(process.resourcesPath, 'bin'))
  }
  // Dev / unpackaged
  dirs.push(join(app.getAppPath(), 'resources', 'bin'))
  dirs.push(join(__dirname, '../../resources/bin'))
  dirs.push(join(process.cwd(), 'resources', 'bin'))
  return dirs
}

export function resolveBinary(name: string, configured?: string): string {
  if (configured && configured.trim() && existsSync(configured.trim())) {
    return configured.trim()
  }

  const winName = process.platform === 'win32' ? `${name}.exe` : name
  for (const dir of candidateDirs()) {
    const local = join(dir, winName)
    if (existsSync(local)) return local
  }

  return winName
}

export async function probeBinary(binPath: string, args: string[]): Promise<boolean> {
  try {
    await execFileAsync(binPath, args, {
      timeout: 15000,
      windowsHide: true,
      maxBuffer: 2 * 1024 * 1024
    })
    return true
  } catch {
    return false
  }
}
