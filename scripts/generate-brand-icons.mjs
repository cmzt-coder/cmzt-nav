// 将 A 套交付原稿按原字节同步到正式站点的静态资源目录。
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const files = [
  ...['horizontal', 'symbol', 'compact'].flatMap((shape) =>
    ['light', 'dark'].map((theme) => {
      const name = `${shape}-${theme}.svg`
      return [name, `brand/index/${name}`]
    }),
  ),
  ['app/favicon.svg', 'brand/index/favicon.svg'],
  ['app/favicon.ico', 'favicon.ico'],
  ['app/app-180.png', 'brand/cmzt-apple-touch-icon.png'],
  ['app/app-192.png', 'icons/icon-192x192.png'],
  ['app/app-512.png', 'icons/icon-512x512.png'],
  ['app/maskable-192.png', 'icons/maskable-192.png'],
  ['app/maskable-512.png', 'icons/maskable-512.png'],
]

await Promise.all(
  files.map(async ([source, target]) => {
    const destination = resolve(root, 'public', target)
    await mkdir(dirname(destination), { recursive: true })
    await copyFile(resolve(root, 'design-assets/index', source), destination)
  }),
)

// 将设计稿的 currentColor 和描边属性带入 SVG symbol，供组件按需引用。
const glyphs = []
for (const [folder, prefix] of [['categories', 'category-'], ['actions', '']]) {
  const sourceDir = resolve(root, 'design-assets/icons', folder)
  for (const filename of (await readdir(sourceDir)).sort()) {
    if (!filename.endsWith('.svg')) continue
    const svg = await readFile(resolve(sourceDir, filename), 'utf8')
    const parts = svg.trim().match(/^<svg\b([^>]*)>([\s\S]*)<\/svg>$/)
    if (!parts || !parts[1].includes('viewBox="0 0 24 24"')) {
      throw new Error(`图标缺少 24 × 24 SVG 画布：${folder}/${filename}`)
    }
    const [, attributes, shapes] = parts
    const presentation = attributes.replace(/\s(?:xmlns|width|height|aria-hidden)="[^"]*"/g, '')
    const id = prefix + filename.slice(0, -4)
    glyphs.push(`  <symbol id="${id}"${presentation}>${shapes}</symbol>`)
  }
}
await writeFile(
  resolve(root, 'public/brand/index/glyphs.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg">\n${glyphs.join('\n')}\n</svg>\n`,
)

console.log('CMZT「页侧索引」素材已同步')
