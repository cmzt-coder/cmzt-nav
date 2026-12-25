export const weatherSource = 'https://open-meteo.com/'

type RecordValue = Record<string, unknown>
const record = (value: unknown): RecordValue =>
  value !== null && typeof value === 'object' ? (value as RecordValue) : {}
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const number = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

// 上海市民政局行政区划代码：仅作名称标准化，不用名称表猜测坐标所属区。
// https://mzj.sh.gov.cn/MZ_zhuzhan1539_0-2-8-1459/20260727/535996b5abd045baac0c65552f4527d9.html
const shanghaiDistricts = [
  ['310101', '黄浦区', 'huangpu'],
  ['310104', '徐汇区', 'xuhui'],
  ['310105', '长宁区', 'changning'],
  ['310106', '静安区', 'jingan'],
  ['310107', '普陀区', 'putuo'],
  ['310109', '虹口区', 'hongkou'],
  ['310110', '杨浦区', 'yangpu'],
  ['310112', '闵行区', 'minhang'],
  ['310113', '宝山区', 'baoshan'],
  ['310114', '嘉定区', 'jiading'],
  ['310115', '浦东新区', 'pudong'],
  ['310116', '金山区', 'jinshan'],
  ['310117', '松江区', 'songjiang'],
  ['310118', '青浦区', 'qingpu'],
  ['310120', '奉贤区', 'fengxian'],
  ['310151', '崇明区', 'chongming'],
]

const searchableName = (value: unknown) =>
  text(value)
    .toLowerCase()
    .replace(/[’'\s-]/g, '')
    .replace(/(?:newarea|district)$/i, '')
const adminCode = (value: unknown) =>
  number(value) ? String(value) : text(value)

function shanghaiDistrict(divisions: RecordValue[], locality: unknown) {
  // 此处只用有区划含义的行政条目或与正式区名完全匹配的 locality。
  for (const entry of divisions) {
    const code = adminCode(entry['chinaAdminCode'])
    if (!/^\d{6}(?:\d{3}){0,2}$/.test(code)) continue
    const match = shanghaiDistricts.find(([id]) => code.startsWith(id))
    if (match) return match[1]
  }
  const names = [
    ...divisions.flatMap((entry) => [entry['name'], entry['isoName']]),
    locality,
  ]
  for (const candidate of names) {
    const value = searchableName(candidate)
    const match = shanghaiDistricts.find(
      ([, name, pinyin]) =>
        value === name ||
        value === name.replace(/(?:新区|区)$/, '') ||
        value === pinyin,
    )
    if (match) return match[1]
  }
  return ''
}

export function resolveLocation(payload: unknown, accuracy: number) {
  const data = record(payload)
  const subdivision = text(data['principalSubdivision'])
  const city = text(data['city'])
  if (/^ip(?:\b|_)/i.test(text(data['lookupSource'])))
    return { label: '', note: '未取得基于坐标的地名' }
  if (data['countryCode'] !== 'CN')
    return { label: city || subdivision, note: '' }

  const entries = record(data['localityInfo'])['administrative']
  const divisions = Array.isArray(entries) ? entries.map(record) : []
  const division = (kind: 'city' | 'district') => {
    const code = kind === 'city' ? /^\d{4}00$/ : /^\d{6}$/
    const suffix = kind === 'city' ? /(?:市|自治州|地区|盟)$/ : /(?:区|县|旗)$/
    return (
      divisions.find((entry) => {
        const id = adminCode(entry['chinaAdminCode'])
        const name = text(entry['name'])
        if (
          !suffix.test(name) ||
          (kind === 'district' && name.endsWith('自治区'))
        )
          return false
        return id
          ? code.test(id) &&
              (kind === 'city' ? !id.endsWith('0000') : !id.endsWith('00'))
          : kind === 'district'
      }) ?? {}
    )
  }
  const shanghai =
    subdivision === '上海市' ||
    subdivision === '上海' ||
    text(data['principalSubdivisionCode']).toUpperCase() === 'CN-SH' ||
    (!subdivision && /^(?:上海市?|Shanghai)$/i.test(city))
  const municipality = /^(?:北京|上海|天津|重庆)市?$/.test(subdivision)
  const cityName = shanghai
    ? '上海市'
    : (municipality ? subdivision : text(division('city')['name'])) ||
      city ||
      subdivision
  if (!number(accuracy) || accuracy > 3000)
    return { label: cityName, note: '定位精度不足' }
  const districtName = shanghai
    ? shanghaiDistrict(divisions, data['locality'])
    : text(division('district')['name'])
  if (!districtName) return { label: cityName, note: '未识别到区县' }
  return {
    label:
      cityName && cityName !== districtName
        ? `${cityName} · ${districtName}`
        : districtName,
    note: '',
  }
}

export function weatherCondition(code: number) {
  if (code === 0) return { label: '晴', icon: '☀️' }
  if (code === 1 || code === 2) return { label: '多云', icon: '🌤️' }
  if (code === 3) return { label: '阴', icon: '☁️' }
  if (code === 45 || code === 48) return { label: '雾', icon: '🌫️' }
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return { label: '雪', icon: '🌨️' }
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return { label: '雨', icon: '🌧️' }
  if ([95, 96, 99].includes(code)) return { label: '雷雨', icon: '⛈️' }
  return { label: '天气未知', icon: '—' }
}

export function parseWeather(payload: unknown) {
  const data = record(payload)
  const current = record(data['current'])
  const daily = record(data['daily'])
  const temperature = current['temperature_2m']
  const code = current['weather_code']
  const highs = daily['temperature_2m_max']
  const lows = daily['temperature_2m_min']
  const codes = daily['weather_code']
  if (
    !number(temperature) ||
    !number(code) ||
    !Array.isArray(highs) ||
    !Array.isArray(lows) ||
    !Array.isArray(codes)
  )
    throw new Error('Invalid forecast')

  const days = Array.from({ length: 4 }, (_, index) => {
    const high: unknown = highs[index]
    const low: unknown = lows[index]
    const dayCode: unknown = codes[index]
    if (!number(high) || !number(low) || !number(dayCode))
      throw new Error('Incomplete forecast')
    return {
      high: Math.round(high),
      low: Math.round(low),
      ...weatherCondition(dayCode),
    }
  })
  return {
    temperature: Math.round(temperature),
    ...weatherCondition(code),
    today: days[0],
    forecast: days.slice(1),
  }
}
