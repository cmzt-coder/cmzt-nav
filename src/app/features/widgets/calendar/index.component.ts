// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Component, Input } from '@angular/core'
import { getDateTime, getDayOfYear } from '@/core/utils'
import type { IComponentItemProps } from '@/core/types'
import { $t } from '@/core/locale'
import { component } from '@/core/store'

@Component({
  standalone: true,
  selector: 'app-calendar',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class CalendarComponent {
  @Input() data!: IComponentItemProps

  readonly component = component()
  date = ''
  day = ''
  week = ''
  dayOfYear = ''

  constructor() {
    const date = getDateTime()
    this.date = $t('_calendarDate', { year: date.year, month: date.month })
    this.day = date.zeroDate
    this.week = date.dayText
    this.dayOfYear = $t('_dayOfYear', { day: getDayOfYear() })
  }
}
