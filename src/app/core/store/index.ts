// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav
import { signal, computed } from '@angular/core'
import { directory, websiteCount as initialWebsiteCount } from './visitor-seed'
import searchJson from '../../../../data/search.json'
import settingsJson from '../../../../data/settings.json'
import tagJson from '../../../../data/tag.json'
import componentJson from '../../../../data/component.json'
import type {
  ISettings,
  ISearchProps,
  ITagProp,
  ITagPropValues,
  INavProps,
  IComponentProps,
} from '@/core/types'

export const settings = signal<ISettings>(settingsJson as ISettings)

export const search = signal<ISearchProps>(searchJson)

export const tagList = signal<ITagPropValues[]>(tagJson)

export const tagMap = computed<ITagProp>(() => {
  const map: ITagProp = {}
  tagList().forEach((item) => {
    if (item.id) {
      map[item.id] = {
        ...item,
      }
    }
  })
  return map
})

export const websiteCount = signal(initialWebsiteCount)

export const navs = signal<INavProps[]>(directory as INavProps[])

export const aiEnabled = signal(false)

export interface VisitorSite {
  aiEnabled?: boolean
  directory: INavProps[]
  websiteCount: number
  settings: ISettings
  search: ISearchProps
}

export function applyVisitorSite(site: VisitorSite) {
  settings.set(site.settings)
  search.set(site.search)
  navs.set(site.directory)
  websiteCount.set(site.websiteCount)
  aiEnabled.set(site.aiEnabled === true)
}

export const component = signal<IComponentProps>(componentJson)
