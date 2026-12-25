// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
import english from './english'
import zh_CN from './zh_CN'
import { STORAGE_KEY_MAP } from '@/core/constants'
import { settings } from '@/core/store'

const o = {
  en: english,
  cn: zh_CN,
}

export function getLocale(): string {
  return localStorage.getItem(STORAGE_KEY_MAP.LANGUAGE) || settings().language
}

const l = getLocale()

export function $t(key: Exclude<keyof typeof zh_CN, '_weeks'>, map?: Record<string, string | number>): string {
  let message = l === 'zh-CN' ? o.cn[key] : o.en[key]
  for (const [name, value] of Object.entries(map ?? {})) {
    message = message.replaceAll(`{${name}}`, String(value))
  }
  return message
}

export function getWeekdays(): string[] {
  return l === 'zh-CN' ? o.cn._weeks : o.en._weeks
}

export function isZhCN(): boolean {
  return l === 'zh-CN'
}

export default o
