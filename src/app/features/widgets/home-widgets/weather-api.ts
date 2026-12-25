import {
  matchShanghaiDistrict,
  nearShanghai,
  type ShanghaiBoundaries,
} from './shanghai-boundaries'

import { parseWeather, resolveLocation } from './weather'

// 仅在用户启用天气后，从浏览器直接查询。不保存坐标，不使用 IP 兜底。
const forecastEndpoint = 'https://api.open-meteo.com/v1/forecast'
const locationEndpoint =
  'https://api.bigdatacloud.net/data/reverse-geocode-client'

async function load(
  endpoint: string,
  coords: GeolocationCoordinates,
  fields: Record<string, string>,
  signal: AbortSignal,
) {
  const url = new URL(endpoint)
  url.search = new URLSearchParams({
    latitude: coords.latitude.toFixed(3),
    longitude: coords.longitude.toFixed(3),
    ...fields,
  }).toString()
  const response = await fetch(url, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!response.ok)
    throw new Error(`Weather request failed: ${response.status}`)
  return (await response.json()) as unknown
}

export async function loadLocation(
  coords: GeolocationCoordinates,
  signal: AbortSignal,
) {
  if (
    nearShanghai(coords) &&
    Number.isFinite(coords.accuracy) &&
    coords.accuracy >= 0 &&
    coords.accuracy <= 3000
  ) {
    try {
      const response = await fetch(
        new URL('weather/shanghai-districts.json', document.baseURI),
        {
          signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
        },
      )
      if (response.ok) {
        const boundaries = (await response.json()) as ShanghaiBoundaries
        const match = matchShanghaiDistrict(
          boundaries,
          [coords.longitude, coords.latitude],
          coords.accuracy + 10,
        )
        if (match)
          return {
            label: match.nearEdge ? '上海市' : `上海市 · ${match.district}`,
            note: match.nearEdge ? '靠近区界' : '',
            localBoundary: true,
          }
      }
    } catch {
      // 区界文件不可用时沿用地名服务。
      signal.throwIfAborted()
    }
  }
  const result = await load(
    locationEndpoint,
    coords,
    { localityLanguage: 'zh' },
    signal,
  )
  return { ...resolveLocation(result, coords.accuracy), localBoundary: false }
}

export async function loadForecast(
  coords: GeolocationCoordinates,
  signal: AbortSignal,
) {
  const result = await load(
    forecastEndpoint,
    coords,
    {
      current: 'temperature_2m,weather_code',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min',
      timezone: 'auto',
      forecast_days: '4',
    },
    signal,
  )
  return parseWeather(result)
}
