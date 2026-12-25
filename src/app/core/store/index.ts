// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav
import { signal, computed } from '@angular/core'
import publicNavs from 'src/generated/directory.json'
import { websiteCount } from 'src/generated/config.json'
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

export { websiteCount }

export const navs = signal<INavProps[]>(publicNavs as INavProps[])

export const component = signal<IComponentProps>(componentJson)
