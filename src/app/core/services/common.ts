// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Injectable, computed, signal } from '@angular/core'
import { Router, ActivatedRoute } from '@angular/router'
import { navs, settings } from '@/core/store'
import { fuzzySearch, getOverIndex } from '@/core/utils'
import type { INavThreeProp } from '@/core/types'
import {
  resolveSideCategory,
  resolveSideRoot,
} from '@/features/directory/side-location'

@Injectable({
  providedIn: 'root',
})
export class CommonService {
  readonly settings = settings
  readonly title = computed(() => settings().title.trim().split(/\s/)[0])
  readonly navs = navs
  readonly sideCategory = signal<ReturnType<typeof resolveSideCategory>>(null)
  readonly sideRoot = signal<ReturnType<typeof resolveSideRoot>>(null)
  readonly searchKeyword = signal('')
  readonly sideView = computed(() => {
    if (this.searchKeyword()) return 'search'
    if (this.sideRoot()) return 'overview'
    return this.sideCategory() ? 'category' : 'home'
  })
  readonly activeSideRootId = computed(() => {
    const view = this.sideView()
    if (view === 'overview') return this.sideRoot()?.id ?? null
    if (view === 'category') return this.sideCategory()?.root.id ?? null
    return null
  })
  readonly currentList = signal<INavThreeProp[]>([])
  overIndex = Number.MAX_SAFE_INTEGER

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
  ) {
    this.activatedRoute.queryParamMap.subscribe((params) => {
      const root = resolveSideRoot(this.navs(), params.get('root'))
      const category = root
        ? null
        : resolveSideCategory(
            this.navs(),
            params.get('id'),
            params.get('parent'),
          )
      this.sideRoot.set(root)
      const keyword = params.get('q')?.trim() ?? ''
      this.sideCategory.set(category)
      this.searchKeyword.set(keyword)
      this.currentList.set(
        keyword
          ? fuzzySearch(this.navs(), keyword)
          : (category?.category.nav ?? []),
      )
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
  }

  onCollapseAll = (e?: Event) => {
    e?.stopPropagation()
    const group = this.sideCategory()?.category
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
    return !!this.sideCategory()?.category.collapsed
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
