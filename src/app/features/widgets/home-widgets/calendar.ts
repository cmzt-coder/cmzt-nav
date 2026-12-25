import { lunarMonths } from './lunar-months'
import { termDays } from './solar-terms'

export const dayMs = 86_400_000
export const chinaOffset = 8 * 3_600_000
export const lunarMonthNames = '正 二 三 四 五 六 七 八 九 十 十一 腊'
  .split(' ')
  .map((month) => month + '月')
export const lunarDayNames =
  '初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十'.split(
    ' ',
  )
const solarNames =
  '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(
    ' ',
  )
const lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Shanghai',
})
const monthStarts = lunarMonths.map(([iso, year, month], index) => ({
  start: Date.parse(iso) / dayMs,
  end:
    index + 1 < lunarMonths.length
      ? Date.parse(lunarMonths[index + 1][0]) / dayMs
      : Infinity,
  year,
  month,
}))

export function lunarInfo(date: Date) {
  const day =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs
  const month =
    date.getFullYear() >= 2022 && date.getFullYear() <= 2032
      ? monthStarts.find((entry) => entry.start <= day && day < entry.end)
      : undefined
  const parts = month
    ? []
    : lunarFormatter.formatToParts(day * dayMs + 4 * 3_600_000)
  const year =
    month?.year ??
    Number(parts.find((part) => String(part.type) === 'relatedYear')?.value)
  const monthName = month
    ? (month.month < 0 ? '闰' : '') + lunarMonthNames[Math.abs(month.month) - 1]
    : (parts.find((part) => part.type === 'month')?.value ?? '')
  const dayNumber = month
    ? day - month.start + 1
    : Number(parts.find((part) => part.type === 'day')?.value)
  const stem = '甲乙丙丁戊己庚辛壬癸'[(year - 4) % 10]
  const branch = '子丑寅卯辰巳午未申酉戌亥'[(year - 4) % 12]
  return {
    date: monthName + lunarDayNames[dayNumber - 1],
    year: stem + branch,
    animal: '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(year - 4) % 12],
  }
}

export function solarText(date: Date) {
  const year = date.getFullYear()
  const month = date.getMonth()
  if (!termDays[year]) return '该年份暂无节气资料'
  for (let i = month * 2; i <= 24; i++) {
    const index = i % 24
    const termMonth = Math.floor(index / 2)
    const day = termDays[year + Math.floor(i / 24)]?.[index]
    if (!day) break
    if (termMonth === month && i < 24 && day < date.getDate()) continue
    if (i < 24 && termMonth === month && day === date.getDate())
      return `今日节气 · ${solarNames[index]}`
    return `下个节气 · ${solarNames[index]}　${termMonth + 1}月${day}日`
  }
  return '下一年节气资料待补充'
}

export function nextAnniversary(month: number, day: number, today: number) {
  for (let i = 0; i < monthStarts.length - 1; i++) {
    const entry = monthStarts[i]
    // 正数月份是普通月。农历三十遇小月时取该月最后一天。
    if (entry.month !== month) continue
    const date = Math.min(entry.start + day - 1, monthStarts[i + 1].start - 1)
    if (date >= today) return date
  }
  return null
}
