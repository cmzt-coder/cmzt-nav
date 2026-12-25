// 从应用的实际 SVG 生成可离线查看的品牌样张。
import fs from 'node:fs/promises'
const root = new URL('../public/brand/', import.meta.url)
const read = (name) => fs.readFile(new URL(name, root), 'utf8')
const inner = (svg) =>
  svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
const light = inner(await read('cmzt-logo-on-light.svg'))
const dark = inner(await read('cmzt-logo-on-dark.svg'))
const mark = inner(await read('cmzt-mark.svg'))
const sprite = inner(await read('cmzt-icons.svg'))
const symbols = [...sprite.matchAll(/<symbol id="([\w-]+)"/g)].map((m) => m[1])
const labels =
  'AI 工具|实用工具|优质网站|学无止境|大前端|Node.js|Golang|Flutter|Python|网络安全|个人导航|通用分类|搜索|菜单|关闭|更多|展开|向右展开|向左收起|折叠切换|切换布局|浅色|深色|同步|设置|切换语言|复制|分享|完成|编辑|移动|删除|添加|减少|上传|停用|引用'.split(
    '|',
  )
if (symbols.length !== labels.length) throw Error('请同步更新样张标签')
const text = (x, y, value, size = 15, color = '#323631', mono = false) =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="${mono ? 'Menlo,monospace' : 'Helvetica Neue,PingFang SC,sans-serif'}">${value}</text>`
const line = (x, y, X, Y) => `<path stroke="#D5D6CB" d="M${x} ${y}L${X} ${Y}"/>`
const put = (x, y, scale, body) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`
const grid = (start, end, cols, y) =>
  symbols
    .slice(start, end)
    .map((id, i) => {
      const x = 46 + (i % cols) * (1008 / cols),
        top = y + Math.floor(i / cols) * 58
      return (
        `<use href="#${id}" x="${x}" y="${top}" width="25" height="25"/>` +
        text(x + 35, top + 18, labels[start + i], 14)
      )
    })
    .join('\n')
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="838" viewBox="0 0 1100 838" color="#30352F" role="img" aria-label="CMZT 索引签品牌样张">
<defs>${sprite}</defs><rect width="1100" height="838" fill="#F7F5EF"/>
${text(44, 45, 'CMZT  /  VISUAL IDENTITY', 14, '#454A45', true)}${text(890, 45, '导航站视觉规范', 16)}${line(44, 63, 1056, 63)}
${put(77, 129, 2.65, light)}<rect x="562" y="84" width="494" height="180" fill="#202322"/>${put(605, 139, 2.55, dark)}
${line(44, 286, 1056, 286)}${text(44, 321, '小尺寸标记', 17)}${[16, 24, 32, 48].map((s, i) => put(207 + i * 98, 345 - s, s / 32, mark) + text(207 + i * 98, 366, `${s} px`, 11, '#595F58', true)).join('')}
${['#202322', '#B94023', '#FF8466', '#F7F5EF'].map((v, i) => `<rect x="${625 + i * 110}" y="310" width="90" height="28" fill="${v}" stroke="#BDBFB2"/>` + text(625 + i * 110, 362, v, 12, '#555A54', true)).join('')}
${line(44, 385, 1056, 385)}${text(44, 421, '分类图标', 20)}${text(859, 421, '24 × 24  /  1.8', 13, '#62685E', true)}${grid(0, 12, 6, 451)}
${line(44, 555, 1056, 555)}${text(44, 592, '操作图标', 20)}${grid(12, symbols.length, 9, 620)}
${line(44, 790, 1056, 790)}${text(44, 819, 'CMZT 导航站', 13)}${text(817, 819, 'INDEX TAB   /   1.0', 13, '#62685E', true)}</svg>`
await fs.writeFile(new URL('cmzt-specimen.svg', root), sheet + '\n')
