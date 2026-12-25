// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { CommonService } from '@/core/services/common'
import { SearchComponent } from '@/features/search/search/index.component'
import { CardComponent } from '@/features/navigation/card/index.component'
import { FooterComponent } from '@/shared/footer/footer.component'
import { ToolbarTitleWebComponent } from '@/shared/toolbar-title/index.component'
import { FixbarComponent } from '@/shared/fixbar/index.component'

@Component({
  standalone: true,
  imports: [
    CmztIconComponent,
    CommonModule,
    SearchComponent,
    CardComponent,
    FooterComponent,
    ToolbarTitleWebComponent,
    FixbarComponent,
  ],
  selector: 'app-mobile',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export default class MobileComponent {
  open: boolean = false

  constructor(public commonService: CommonService) {}

  handleCilckNav(id: number) {
    this.commonService.handleClickClass(id)
    this.handleToggleOpen()
  }

  handleToggleOpen() {
    this.open = !this.open
  }
}
