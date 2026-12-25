// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Injectable, computed } from '@angular/core'
import { Router, ActivatedRoute } from '@angular/router'
import { navs, settings } from '@/core/store'
import {
  queryString,
  fuzzySearch,
  matchCurrentList,
  getOverIndex,
  getClassById,
} from '@/core/utils'
import type { INavThreeProp } from '@/core/types'
import event from '@/core/utils/mitt'

@Injectable({
  providedIn: 'root',
})
export class CommonService {
  readonly settings = settings
  readonly title = computed(() => settings().title.trim().split(/\s/)[0])
  readonly navs = navs
  currentList: INavThreeProp[] = []
  twoIndex = 0
  oneIndex = 0
  sliceMax = 0
  selectedThreeIndex = 0 // 第三级菜单选中
  searchKeyword = ''
  overIndex = Number.MAX_SAFE_INTEGER

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
  ) {
    const getData = () => {
      const { id, q } = queryString()
      const { oneIndex, twoIndex, threeIndex } = getClassById(id)
      this.oneIndex = oneIndex
      this.twoIndex = twoIndex
      this.selectedThreeIndex = threeIndex
      this.searchKeyword = q

      if (q) {
        this.currentList = fuzzySearch(this.navs(), q)
      } else {
        this.currentList = matchCurrentList()
      }
    }

    this.activatedRoute.queryParams.subscribe(() => {
      this.sliceMax = 0
      getData()
      setTimeout(() => {
        this.sliceMax = Number.MAX_SAFE_INTEGER
      }, 100)
    })
  }

  handleClickClass(id: number) {
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: {
        id,
        _: Date.now(),
      },
    })
    event.emit('SEARCH_FOCUS')
  }

  onCollapseAll = (e?: Event) => {
    e?.stopPropagation()
    const group = this.navs()[this.oneIndex]?.nav[this.twoIndex]
    if (!group) return
    group.collapsed = !group.collapsed
    for (const item of group.nav) {
      item.collapsed = group.collapsed
    }
  }

  trackByItem(a: any, item: any) {
    return item.title
  }

  trackByItemWeb(a: any, item: any) {
    return item.id
  }

  get collapsed() {
    try {
      return !!this.navs()[this.oneIndex].nav[this.twoIndex].collapsed
    } catch {
      return false
    }
  }

  onCollapse = (item: INavThreeProp) => {
    item.collapsed = !item.collapsed
  }

  getOverIndex(selector: string) {
    queueMicrotask(() => {
      const overIndex = getOverIndex(selector)
      if (this.overIndex === overIndex) {
        return
      }
      this.overIndex = overIndex
    })
  }

  setOverIndex() {
    this.overIndex = Number.MAX_SAFE_INTEGER
  }
}
