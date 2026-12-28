// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import qs from 'qs'
import {
  IWebProps,
  INavThreeProp,
  INavProps,
  ISearchItemProps,
  IWebTag,
} from '../types'
import type { ThemeType } from '../types'
import { STORAGE_KEY_MAP } from '@/core/constants'
import { CODE_SYMBOL } from '@/core/constants/symbol'
import { SearchType } from '@/features/search/search/types'
import { resolveSideCategory } from '@/features/directory/side-location'
import { navs, search, settings, tagMap } from '@/core/store'
import { $t, getWeekdays } from '@/core/locale'
import event from '@/core/utils/mitt'

export function randomInt(max: number) {
  return Math.floor(Math.random() * max)
}

export function fuzzySearch(
  navList: INavProps[],
  keyword: string,
): INavThreeProp[] {
  if (!keyword.trim()) {
    return []
  }
  keyword = keyword.toLowerCase()

  const { type, id, parent } = queryString()
  const sType = Number(type) || SearchType.All
  const navData: IWebProps[] = []
  let resultList: INavThreeProp[] = [
    { nav: navData, id: -1, title: $t('_searchRes'), icon: '' },
  ]
  const urlRecordMap = new Map<number, boolean>()

  if (sType === SearchType.Class) {
    resultList = []
  }

  function f(arr?: any[]) {
    arr = arr || navList

    outerLoop: for (let i = 0; i < arr.length; i++) {
      const item = arr[i]

      if (sType === SearchType.Class) {
        if (item.title) {
          if (
            (item.title.toLowerCase().includes(keyword) ||
              item.id == keyword) &&
            item.nav?.[0]?.name
          ) {
            resultList.push(item)
          }
        }

        if (Array.isArray(item.nav)) {
          f(item.nav)
        }
        continue
      }

      if (Array.isArray(item.nav)) {
        f(item.nav)
      }

      if (item.name) {
        item.name = getTextContent(item.name)
        item.desc = getTextContent(item.desc)
        const name = item.name.toLowerCase()
        const desc = item.desc.toLowerCase()
        const url = item.url.toLowerCase()
        const isCode = desc[0] === CODE_SYMBOL
        if (isCode) {
          continue
        }

        const searchTitle = (): boolean => {
          if (name.includes(keyword)) {
            let result = item
            const regex = new RegExp(`(${keyword})`, 'i')
            result.__name__ = result.name
            result.name = result.name.replace(regex, '<b>$1</b>')

            if (!urlRecordMap.has(result.id)) {
              urlRecordMap.set(result.id, true)
              navData.push(result)
              return true
            }
          }
          return false
        }

        const searchUrl = (): any => {
          if (url.includes(keyword)) {
            if (!urlRecordMap.has(item.id)) {
              urlRecordMap.set(item.id, true)
              navData.push(item)
              return true
            }
          }

          const find = item.tags.some((item: IWebTag) =>
            item.url?.includes(keyword),
          )
          if (find) {
            if (!urlRecordMap.has(item.id)) {
              urlRecordMap.set(item.id, true)
              navData.push(item)
              return true
            }
          }
        }

        const searchDesc = (): boolean => {
          if (desc.includes(keyword)) {
            let result = item
            const regex = new RegExp(`(${keyword})`, 'i')
            result.__desc__ = result.desc
            result.desc = result.desc.replace(regex, '<b>$1</b>')

            if (!urlRecordMap.has(result.id)) {
              urlRecordMap.set(result.id, true)
              navData.push(result)
              return true
            }
          }
          return false
        }

        const searchQuick = (): boolean => {
          if (item.top && name.includes(keyword)) {
            let result = item
            const regex = new RegExp(`(${keyword})`, 'i')
            result.__name__ = result.name
            result.name = result.name.replace(regex, '<b>$1</b>')

            if (!urlRecordMap.has(result.id)) {
              urlRecordMap.set(result.id, true)
              navData.push(result)
              return true
            }
          }
          return false
        }

        const searchTags = () => {
          return item.tags.forEach((tag: IWebTag) => {
            if (tagMap()[tag.id]?.name?.toLowerCase() === keyword) {
              if (!urlRecordMap.has(item.id)) {
                urlRecordMap.set(item.id, true)
                navData.push(item)
              }
            }
          })
        }

        const searchId = (): boolean => {
          if (item.id == keyword) {
            navData.push(item)
            return true
          }
          return false
        }

        try {
          switch (sType) {
            case SearchType.Url:
              searchUrl()
              break

            case SearchType.Title:
              searchTitle()
              break

            case SearchType.Desc:
              searchDesc()
              break

            case SearchType.Quick:
              searchQuick()
              break

            case SearchType.Tag:
              searchTags()
              break

            case SearchType.Id:
              if (searchId()) {
                break outerLoop
              }
              break

            default:
              searchTitle()
              searchDesc()
              searchUrl()
          }
        } catch (error) {
          console.error(error)
        }
      }
    }
  }

  if (sType === SearchType.Current) {
    const groups = resolveSideCategory(navList, id, parent)?.category.nav ?? navList[0]?.nav[0]?.nav
    if (groups) f(groups)
  } else {
    f()
  }

  if (sType !== SearchType.Class && navData.length <= 0) {
    return []
  }
  return resultList
}

export function randomColor(): string {
  const randomValue = Math.floor(Math.random() * 0xffffff)
  const hexColor = randomValue.toString(16).padStart(6, '0')
  return `#${hexColor}`
}

export function queryString(cached: boolean = true) {
  const { href } = location
  const search = href.split('?')[1] || ''
  const parseQs = qs.parse(search)
  let id = parseQs['id']
  let parent = parseQs['parent']

  if (cached && parseQs['id'] == null) {
    try {
      const location = localStorage.getItem(STORAGE_KEY_MAP.LOCATION)
      if (location) {
        const localLocation = JSON.parse(location)
        id = localLocation.id
        parent = localLocation.parent
      }
    } catch {}
  }

  return {
    ...parseQs,
    type: parseQs['type'],
    q: (parseQs['q'] || '') as string,
    root: parseQs['root'],
    id,
    parent,
  } as const
}

export function setLocation() {
  const { id, parent } = queryString()

  window.localStorage.setItem(
    STORAGE_KEY_MAP.LOCATION,
    JSON.stringify({
      id,
      parent,
    }),
  )
}

export function getDefaultSearchEngine(): ISearchItemProps {
  const enabled = search().list.filter((item) => !item.blocked)
  let DEFAULT = (enabled[0] || {}) as ISearchItemProps
  try {
    const engine = window.localStorage.getItem(STORAGE_KEY_MAP.SEARCH_ENGINE)
    if (engine) {
      const local = JSON.parse(engine)
      const findItem = enabled.find((item) => item.name === local.name)
      if (findItem) {
        DEFAULT = findItem
      }
    }
  } catch {}
  return DEFAULT
}

export function setDefaultSearchEngine(engine: ISearchItemProps) {
  window.localStorage.setItem(
    STORAGE_KEY_MAP.SEARCH_ENGINE,
    JSON.stringify(engine),
  )
}

export function isDark(): boolean {
  const storageVal = window.localStorage.getItem(STORAGE_KEY_MAP.IS_DARK)
  const darkMode = window?.matchMedia?.('(prefers-color-scheme: dark)')?.matches

  if (!storageVal && darkMode) {
    return darkMode
  }

  return Boolean(Number(storageVal))
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (error: any) {
    event.emit('MESSAGE', {
      type: 'error',
      message: error.message,
    })
    return false
  }
}

export async function isValidImg(
  url: string,
): Promise<{ valid: boolean; url: string }> {
  const payload = {
    valid: false,
    url,
  }
  if (!url) return payload

  if (url === 'null' || url === 'undefined') return payload

  const { protocol } = window.location

  if (protocol === 'https:' && url.startsWith('http:')) return payload

  return new Promise((resolve) => {
    const img = document.createElement('img')
    img.src = url
    img.style.display = 'none'
    img.onload = () => {
      img.parentNode?.removeChild(img)
      payload.valid = true
      resolve(payload)
    }
    img.onerror = () => {
      img.parentNode?.removeChild(img)
      resolve(payload)
    }
    document.body.append(img)
  })
}

// value 可能含有标签元素，用于过滤掉标签获取纯文字
export function getTextContent(value: string = ''): string {
  if (!value) return ''
  return value.replace(/<b>|<\/b>/g, '')
}

export function matchCurrentList(): INavThreeProp[] {
  const { id } = queryString()
  const { oneIndex, twoIndex } = getClassById(id)
  let data: INavThreeProp[] = []
  const navsData = navs()

  try {
    if (
      navsData[oneIndex] &&
      navsData[oneIndex]?.nav?.length > 0
    ) {
      data = navsData[oneIndex].nav[twoIndex].nav
    } else {
      data = []
    }
  } catch {
    data = []
  }

  return data
}

export function addZero(n: number): string {
  return String(n).padStart(2, '0')
}

// 获取第几个元素超出父节点宽度
export function getOverIndex(selector: string): number {
  const els = document.querySelectorAll(selector)
  let overIndex = Number.MAX_SAFE_INTEGER
  if (els.length <= 0) {
    return overIndex
  }
  const parentEl = els[0].parentNode as HTMLElement
  const parentWidth = parentEl!.clientWidth as number
  let scrollWidth = 0
  for (let i = 0; i < els.length; i++) {
    const el = els[i]
    scrollWidth += el.clientWidth
    if (scrollWidth > parentWidth) {
      overIndex = i - 1
      break
    }
  }
  return overIndex
}

export function isMobile() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  )
}

// 今年第几天
export function getDayOfYear() {
  const now = new Date()
  const startOfYear = new Date(now.getFullYear(), 0, 0)
  // @ts-ignore
  const diff = now - startOfYear
  const oneDay = 1000 * 60 * 60 * 24
  return Math.floor(diff / oneDay)
}

export function getDateTime() {
  const weeks = getWeekdays()
  const now = new Date()
  const year = now.getFullYear()
  const hours = addZero(now.getHours())
  const minutes = addZero(now.getMinutes())
  const seconds = addZero(now.getSeconds())
  const month = now.getMonth() + 1
  const date = now.getDate()
  const day = now.getDay()
  const zeroDate = addZero(date)
  return {
    year,
    hours,
    minutes,
    seconds,
    month,
    date,
    zeroDate,
    dayText: weeks[day],
  } as const
}

export function getDefaultTheme(): ThemeType {
  const { theme, appTheme } = settings()
  const selected = isMobile() && appTheme !== 'Current' ? appTheme : theme
  return selected === 'Shortcut' ? 'Shortcut' : 'Side'
}

export function getClassById(id: unknown, initValue = 0, isWebId = false) {
  id = Number(id)
  let oneIndex = initValue
  let twoIndex = initValue
  let threeIndex = initValue
  let parentId = -1
  const breadcrumb: string[] = []
  const navsData = navs()

  outerLoop: for (let i = 0; i < navsData.length; i++) {
    const item = navsData[i]
    if (item.id === id) {
      oneIndex = i
      breadcrumb.push(item.title)
      break
    }
    if (Array.isArray(item.nav)) {
      for (let j = 0; j < item.nav.length; j++) {
        const twoItem = item.nav[j]
        if (twoItem.id === id) {
          parentId = item.id
          oneIndex = i
          twoIndex = j
          breadcrumb.push(item.title, twoItem.title)
          break outerLoop
        }
        if (Array.isArray(twoItem.nav)) {
          for (let k = 0; k < twoItem.nav.length; k++) {
            const threeItem = twoItem.nav[k]
            if (threeItem.id === id) {
              parentId = twoItem.id
              oneIndex = i
              twoIndex = j
              threeIndex = k
              breadcrumb.push(item.title, twoItem.title, threeItem.title)
              break outerLoop
            }
            if (isWebId) {
              if (Array.isArray(threeItem.nav)) {
                for (let l = 0; l < threeItem.nav.length; l++) {
                  const web = threeItem.nav[l]
                  if (web.id === id) {
                    parentId = threeItem.id
                    oneIndex = i
                    twoIndex = j
                    threeIndex = k
                    breadcrumb.push(item.title, twoItem.title, threeItem.title)
                    break outerLoop
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  return { parentId, oneIndex, twoIndex, threeIndex, breadcrumb } as const
}

export function scrollIntoViewLeft(
  parentElement: HTMLElement,
  target: HTMLElement,
  config?: ScrollToOptions,
) {
  if (!parentElement || !target) {
    return
  }
  const containerWidth = parentElement.offsetWidth
  const categoryWidth = target.offsetWidth
  const categoryLeft = target.offsetLeft
  const scrollPosition = categoryLeft - (containerWidth - categoryWidth) / 2
  parentElement.scrollTo({
    left: scrollPosition,
    behavior: 'smooth',
    ...config,
  })
}

export function imageErrorHidden(el: Event) {
  // @ts-ignore
  el.target.style.display = 'none'
}
