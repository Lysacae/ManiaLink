import { createWriteStream, existsSync, mkdirSync, chmodSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { pipeline } from 'stream/promises'
import { Readable } from 'stream'

const __dirname = dirname(fileURLToPath(import.meta.url))
const binDir = join(__dirname, '..', 'resources', 'bin')
mkdirSync(binDir, { recursive: true })

const isWin = process.platform === 'win32'

async function download(url, dest) {
  console.log(`↓ ${url}`)
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest))
  if (!isWin) chmodSync(dest, 0o755)
  console.log(`✓ ${dest}`)
}

async function main() {
  const ytdlpName = isWin ? 'yt-dlp.exe' : 'yt-dlp'
  const ytdlpUrl = isWin
    ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe'
    : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp'
  const ytdlpDest = join(binDir, ytdlpName)
  if (!existsSync(ytdlpDest)) {
    await download(ytdlpUrl, ytdlpDest)
  } else {
    console.log(`skip ${ytdlpName}`)
  }

  // ffmpeg: essential builds (Windows zip) or leave PATH
  if (isWin) {
    const ffmpegDest = join(binDir, 'ffmpeg.exe')
    if (!existsSync(ffmpegDest)) {
      console.log('ffmpeg: téléchargement de la build Windows (gyan.dev essentials)…')
      const zipUrl = 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip'
      const zipPath = join(binDir, 'ffmpeg.zip')
      await download(zipUrl, zipPath)

      const { execFileSync } = await import('child_process')
      const { readdirSync, copyFileSync, rmSync, statSync } = await import('fs')

      const extractDir = join(binDir, '_ffmpeg_extract')
      mkdirSync(extractDir, { recursive: true })
      try {
        execFileSync(
          'powershell',
          ['-NoProfile', '-Command', `Expand-Archive -Force -Path "${zipPath}" -DestinationPath "${extractDir}"`],
          { stdio: 'inherit' }
        )
        // Find ffmpeg.exe recursively
        function findExe(dir) {
          for (const name of readdirSync(dir)) {
            const p = join(dir, name)
            const st = statSync(p)
            if (st.isDirectory()) {
              const f = findExe(p)
              if (f) return f
            } else if (name.toLowerCase() === 'ffmpeg.exe') {
              return p
            }
          }
          return null
        }
        const found = findExe(extractDir)
        if (!found) throw new Error('ffmpeg.exe introuvable dans l’archive')
        copyFileSync(found, ffmpegDest)
        // also copy ffprobe if present
        const probe = found.replace(/ffmpeg\.exe$/i, 'ffprobe.exe')
        if (existsSync(probe)) {
          copyFileSync(probe, join(binDir, 'ffprobe.exe'))
        }
        console.log('✓ ffmpeg.exe')
      } finally {
        try {
          rmSync(zipPath, { force: true })
          rmSync(extractDir, { recursive: true, force: true })
        } catch {
          /* ignore */
        }
      }
    } else {
      console.log('skip ffmpeg.exe')
    }
  } else {
    console.log('Place ffmpeg dans resources/bin ou dans le PATH.')
  }

  console.log('Binaires prêts.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
