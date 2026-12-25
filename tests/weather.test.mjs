import assert from 'node:assert/strict'
import test from 'node:test'
import {
  resolveLocation,
  parseWeather,
} from '../src/app/features/widgets/home-widgets/weather.ts'

test('地名优先使用市和区县，粗略定位只显示市，直辖市不重复', () => {
  const jinan = {
    countryCode: 'CN',
    city: '济南市',
    principalSubdivision: '山东省',
    locality: '趵突泉街道',
    localityInfo: {
      administrative: [
        { name: '济南市', chinaAdminCode: '370100' },
        { name: '历下区', chinaAdminCode: '370102' },
        { name: '趵突泉街道' },
      ],
    },
  }
  assert.equal(resolveLocation(jinan, 150).label, '济南市 · 历下区')
  assert.equal(resolveLocation(jinan, 8000).label, '济南市')
  assert.equal(
    resolveLocation(
      { countryCode: 'CN', city: '上海市', principalSubdivision: '上海市' },
      150,
    ).label,
    '上海市',
  )
  assert.equal(resolveLocation({}, 150).label, '')
})

test('上海区名可从区划代码、英文行政名或精确 locality 识别，不把街道当区', () => {
  const base = {
    countryCode: 'CN',
    city: '上海市',
    principalSubdivision: '上海市',
  }
  const label = (extra, accuracy = 100) =>
    resolveLocation({ ...base, ...extra }, accuracy)
  assert.deepEqual(label({ locality: '浦东新区' }), {
    label: '上海市 · 浦东新区',
    note: '',
  })
  assert.equal(
    label({ localityInfo: { administrative: [{ name: 'Jing’an District' }] } })
      .label,
    '上海市 · 静安区',
  )
  assert.equal(
    label({
      localityInfo: {
        administrative: [{ name: '陆家嘴街道', chinaAdminCode: 310115005 }],
      },
    }).label,
    '上海市 · 浦东新区',
  )
  assert.deepEqual(label({ locality: '陆家嘴街道' }), {
    label: '上海市',
    note: '未识别到区县',
  })
  assert.deepEqual(label({ locality: '浦东新区' }, 6000), {
    label: '上海市',
    note: '定位精度不足',
  })
  assert.equal(
    label({ locality: '浦东新区', lookupSource: 'ip address' }).label,
    '',
  )
})

test('天气解析区分今天和未来三天，并拒绝不完整的预报', () => {
  const response = {
    current: { temperature_2m: 8.1, weather_code: 2 },
    daily: {
      temperature_2m_max: [9, 8, 10, 9],
      temperature_2m_min: [1, 0, 2, 1],
      weather_code: [2, 0, 2, 3],
    },
  }
  const actual = parseWeather(response)
  assert.equal(actual.temperature, 8)
  assert.equal(actual.today.high, 9)
  assert.deepEqual(
    actual.forecast.map(({ label }) => label),
    ['晴', '多云', '阴'],
  )
  assert.throws(
    () => parseWeather({ ...response, daily: {} }),
    /Invalid forecast/,
  )
  assert.throws(
    () =>
      parseWeather({
        ...response,
        daily: { ...response.daily, weather_code: [0] },
      }),
    /Incomplete forecast/,
  )
})
