// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Component, Input } from '@angular/core'
import { settings } from '@/core/store'
import type { IComponentItemProps } from '@/core/types'
import { $t } from '@/core/locale'
import { component } from '@/core/store'

@Component({
  standalone: true,
  selector: 'app-runtime',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class RuntimeComponent {
  @Input() data!: IComponentItemProps

  readonly component = component()
  runDays = 0
  unit = ''

  constructor() {
    let now = Date.now() - settings().runtime
    now = now < 0 ? 0 : now
    const diffYear = Math.floor(now / (1000 * 60 * 60 * 24 * 365))
    if (diffYear > 0) {
      this.runDays = diffYear
      this.unit = $t('_year')
    } else {
      this.runDays = Math.floor(now / (1000 * 60 * 60 * 24))
      this.unit = $t('_day')
    }
  }
}
