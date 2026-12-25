// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav
import { Component, ChangeDetectionStrategy, Input } from '@angular/core'
import { CommonModule } from '@angular/common'
import type { IWebProps } from '@/core/types'
import { getClassById } from '@/core/utils/index'
import { CommonService } from '@/core/services/common'

@Component({
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-breadcrumb',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class BreadcrumbComponent {
  @Input() data!: IWebProps

  constructor(public commonService: CommonService) {}

  handleClick(e: Event) {
    e.stopPropagation()
    const data = getClassById(this.data.id, void 0, true)
    if (data.parentId === -1) {
      return
    }
    this.commonService.handleClickClass(data.parentId)
  }
}
