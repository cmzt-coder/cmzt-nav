// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import {
  Component,
  ViewChild,
  ElementRef,
  ViewChildren,
  QueryList,
} from '@angular/core'
import { CommonModule } from '@angular/common'
import { randomBgImg, removeBgImg, scrollIntoViewLeft } from '@/core/utils'
import { CommonService } from '@/core/services/common'
import { ComponentGroupComponent } from '@/features/widgets/component-group/index.component'
import { WebMoreMenuComponent } from '@/features/directory/web-more-menu/index.component'
import { SearchComponent } from '@/features/search/search/index.component'
import { NzSpinModule } from 'ng-zorro-antd/spin'
import { NzTooltipModule } from 'ng-zorro-antd/tooltip'
import { CardComponent } from '@/features/navigation/card/index.component'
import { NoDataComponent } from '@/shared/no-data/no-data.component'
import { FooterComponent } from '@/shared/footer/footer.component'
import { FixbarComponent } from '@/shared/fixbar/index.component'
import { ToolbarTitleWebComponent } from '@/shared/toolbar-title/index.component'
import { SideImagesComponent } from '@/shared/side-images/index.component'
import { ClassTabsComponent } from '@/features/directory/class-tabs/index.component'
import type { INavProps } from '@/core/types'
import { SidebarComponent } from '@/features/directory/sidebar/index.component'

@Component({
  standalone: true,
  imports: [
    CmztIconComponent,
    CommonModule,
    ToolbarTitleWebComponent,
    ComponentGroupComponent,
    WebMoreMenuComponent,
    SearchComponent,
    NzSpinModule,
    NzTooltipModule,
    CardComponent,
    NoDataComponent,
    FooterComponent,
    FixbarComponent,
    SideImagesComponent,
    ClassTabsComponent,
    SidebarComponent,
  ],
  selector: 'app-light',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export default class LightComponent {
  @ViewChild('parent') parentElement!: ElementRef
  @ViewChild(ComponentGroupComponent) componentChild!: ComponentGroupComponent
  @ViewChildren('item') items!: QueryList<ElementRef>

  componentMaxWidth = ''

  constructor(public commonService: CommonService) {}

  get isEllipsis() {
    return this.commonService.settings().lightOverType === 'ellipsis'
  }

  ngOnInit() {
    randomBgImg()
  }

  ngOnDestroy() {
    this.commonService.setOverIndex()
    removeBgImg()
  }

  ngAfterViewInit() {
    if (this.isEllipsis) {
      this.commonService.getOverIndex('.top-nav .over-item')
    } else {
      scrollIntoViewLeft(
        this.parentElement.nativeElement,
        this.items.toArray()[this.commonService.oneIndex].nativeElement,
        {
          behavior: 'auto',
        },
      )
    }

    if (this.componentChild) {
      setTimeout(() => {
        this.componentMaxWidth =
          Math.max(...this.componentChild.getWidths()) + 'px'
      })
    }
  }

  handleClickTop(e: any, data: INavProps) {
    this.commonService.handleClickClass(data.id)
    if (!this.isEllipsis) {
      scrollIntoViewLeft(this.parentElement.nativeElement, e.target)
    }
  }
}
