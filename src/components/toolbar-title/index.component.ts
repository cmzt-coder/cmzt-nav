// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from 'src/components/cmzt-icon/index.component'
import { Component, Input, Output, EventEmitter } from '@angular/core'
import { CommonModule } from '@angular/common'
import type { INavThreeProp } from 'src/types'

@Component({
  standalone: true,
  imports: [CmztIconComponent, CommonModule],
  selector: 'app-toolbar-title',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class ToolbarTitleWebComponent {
  @Input() dataSource!: INavThreeProp
  @Output() onCollapse = new EventEmitter()
}
