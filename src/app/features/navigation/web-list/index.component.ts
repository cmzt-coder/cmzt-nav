// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Component, DestroyRef, Input } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { CommonModule } from '@angular/common'
import { navs } from '@/core/store'
import type { IWebProps } from '@/core/types'
import { TopType } from '@/core/types'
import { queryString, fuzzySearch, isMobile, getDefaultTheme } from '@/core/utils'
import { isNumber } from '@/core/utils/pureUtils'
import { ActivatedRoute, Router } from '@angular/router'
import { CommonService } from '@/core/services/common'
import { JumpService } from '@/core/services/jump'
import { NzTooltipModule } from 'ng-zorro-antd/tooltip'
import { DEFAULT_SORT_INDEX } from '@/core/constants/symbol'
import { CardComponent } from '@/features/navigation/card/index.component'
import event from '@/core/utils/mitt'


@Component({
  standalone: true,
  imports: [CommonModule, NzTooltipModule, CardComponent],
  selector: 'app-web-list',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class WebListComponent {
  @Input() type: 'dock' | '' = ''
  @Input() dockCount = 4
  @Input() iconSize = 70
  @Input() max: number = 110
  @Input() search = true
  @Input() overflow = false

  dataList: IWebProps[] = []

  constructor(
    private router: Router,
    private destroyRef: DestroyRef,
    public jumpService: JumpService,
    private activatedRoute: ActivatedRoute,
    public commonService: CommonService,
  ) {}

  ngOnInit() {
    this.getTopWeb()
    const pinnedWebsites = this.dataList
    this.activatedRoute.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const { q } = queryString()
      if (this.search && q.trim()) {
        this.dataList = fuzzySearch(navs(), q)[0]?.nav.slice(0, this.max) ?? []
      } else {
        this.dataList = pinnedWebsites
      }
    })
  }

  // 获取置顶WEB
  getTopWeb() {
    let path = this.router.url.split('?')[0].replace('/', '')
    if (!path) {
      path = getDefaultTheme()
    }
    path = path[0].toUpperCase() + path.slice(1)
    const dataList: IWebProps[] = []
    const max = this.max
    let dockList: IWebProps[] = []

    function r(nav: any) {
      if (!Array.isArray(nav)) return

      for (let i = 0; i < nav.length; i++) {
        if (dataList.length > max) {
          break
        }

        const item = nav[i]
        if (item.url) {
          if (item.top) {
            const isMatch = (item.topTypes || []).some(
              (v: number) => path === TopType[v],
            )
            if (isMatch) {
              dataList.push(item)
            }
          }
        } else {
          r(item.nav)
        }
      }
    }
    r(navs())

    // @ts-ignore
    this.dataList = dataList.sort((a: any, b: any) => {
      const aIdx = isNumber(a.index) ? Number(a.index) : DEFAULT_SORT_INDEX
      const bIdx = isNumber(b.index) ? Number(b.index) : DEFAULT_SORT_INDEX
      return aIdx - bIdx
    })
    if (this.type === 'dock') {
      const dockCount = isMobile() ? 5 : this.dockCount
      dockList = this.dataList.slice(0, dockCount)
      event.emit('DOCK_LIST', dockList)
      this.dataList = this.dataList.slice(dockCount)
    }
  }
}
