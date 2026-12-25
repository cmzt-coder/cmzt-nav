// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Injectable } from '@angular/core'
import { Router } from '@angular/router'
import { SiteVisitsService } from './site-visits'
import {
  CODE_SYMBOL,
  SELF_SYMBOL,
  ROUTER_SYMBOL,
} from '@/core/constants/symbol'

@Injectable({
  providedIn: 'root',
})
export class JumpService {
  constructor(
    private router: Router,
    private siteVisits: SiteVisitsService,
  ) {}

  goUrl(e: any, url: string | null | undefined, trackSite = false) {
    e?.stopPropagation?.()
    e?.preventDefault?.()

    if (typeof url !== 'string' || !url) {
      return
    }
    const firstSymbol = url[0]

    // Code
    if (firstSymbol === CODE_SYMBOL) {
      return
    }

    if (firstSymbol === ROUTER_SYMBOL) {
      this.router.navigate([url.slice(1)])
      return
    }

    if (trackSite) this.siteVisits.record(url)

    const self = firstSymbol === SELF_SYMBOL
    if (self) {
      window.open(url.slice(1), '_self')
    } else {
      window.open(url)
    }
  }
}
