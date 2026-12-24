// 从 CMZT 矢量徽标生成 PWA 与 Apple Touch 图标，避免保存多份手工位图。
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const mark = await readFile(path.join(root, 'public/brand/cmzt-mark.svg'))

async function renderIcon(size, relativePath) {
  const inset = Math.round(size * 0.12)
  const inner = size - inset * 2
  const glyph = await sharp(mark).resize(inner, inner).png().toBuffer()
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: '#F4F8FF',
    },
  })
    .composite([{ input: glyph, left: inset, top: inset }])
    .png()
    .toFile(path.join(root, relativePath))
}

await Promise.all([
  renderIcon(180, 'public/brand/cmzt-apple-touch-icon.png'),
  renderIcon(192, 'public/icons/icon-192x192.png'),
  renderIcon(512, 'public/icons/icon-512x512.png'),
])

console.log('CMZT 品牌图标已生成')
