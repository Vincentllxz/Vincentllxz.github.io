import { stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const imagesDir = path.resolve('public/images')
type ImageSize = { width: number; height: number }
const cache = new Map<string, { mtimeMs: number; size: ImageSize }>()

export async function publicImageSize(src: string) {
  if (!src.startsWith('/images/')) return

  try {
    const pathname = decodeURIComponent(src.split(/[?#]/, 1)[0])
    const file = path.resolve(imagesDir, pathname.slice('/images/'.length))
    if (!file.startsWith(imagesDir + path.sep)) return

    const { mtimeMs } = await stat(file)
    const cached = cache.get(file)
    if (cached?.mtimeMs === mtimeMs) return cached.size

    const { autoOrient: size } = await sharp(file).metadata()
    cache.set(file, { mtimeMs, size })
    return size
  } catch {
    // A missing or unreadable image can still be rendered without size hints.
    return undefined
  }
}
