import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { matchShanghaiDistrict } from '../src/app/features/widgets/home-widgets/shanghai-boundaries.ts'

const data = JSON.parse(
  readFileSync(
    new URL('../public/weather/shanghai-districts.json', import.meta.url),
    'utf8',
  ),
)

test('上海本地区界覆盖 16 区，可识别地标所在区，不匹配市外点', () => {
  assert.equal(Object.keys(data).length, 16)
  assert.deepEqual(matchShanghaiDistrict(data, [121.5064, 31.2453], 50), {
    district: '浦东新区',
    nearEdge: false,
  })
  assert.equal(
    matchShanghaiDistrict(data, [121.443, 31.223], 50)?.district,
    '静安区',
  )
  assert.equal(matchShanghaiDistrict(data, [120.5853, 31.2989], 50), null)
})

test('位置误差接触边界时保留市级提示，不把多边形内洞当成区内', () => {
  const sample = {
    测试区: [
      [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
        [
          [0.4, 0.4],
          [0.6, 0.4],
          [0.6, 0.6],
          [0.4, 0.6],
          [0.4, 0.4],
        ],
      ],
    ],
  }
  assert.equal(matchShanghaiDistrict(sample, [0.001, 0.5], 200)?.nearEdge, true)
  assert.equal(matchShanghaiDistrict(sample, [0.5, 0.5], 50), null)
})
