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
import { settings } from '@/core/store'
import { compilerTemplate } from '@/core/utils/utils'
import { scrollIntoViewLeft } from '@/core/utils'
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
import { SwiperComponent } from '@/shared/swiper/index.component'
import { SafeHtmlPipe } from '@/shared/pipes/safeHtml.pipe'
import { ToolbarTitleWebComponent } from '@/shared/toolbar-title/index.component'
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
    SwiperComponent,
    SafeHtmlPipe,
    ClassTabsComponent,
    SidebarComponent,
  ],
  selector: 'app-sim',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export default class SimComponent {
  @ViewChild('parent') parentRef!: ElementRef
  @ViewChildren('item') itemsRef!: QueryList<ElementRef>

  readonly description: string = compilerTemplate(settings().simThemeDesc)

  constructor(public commonService: CommonService) {}

  ngOnDestroy() {
    this.commonService.setOverIndex()
  }

  get isEllipsis() {
    return this.commonService.settings().simOverType === 'ellipsis'
  }

  ngAfterViewInit() {
    if (this.isEllipsis) {
      this.commonService.getOverIndex('.top-nav .over-item')
    } else {
      scrollIntoViewLeft(
        this.parentRef.nativeElement,
        this.itemsRef.toArray()[this.commonService.oneIndex].nativeElement,
        {
          behavior: 'auto',
        },
      )
    }
  }

  handleClickTop(e: any, data: INavProps) {
    this.commonService.handleClickClass(data.id)
    if (!this.isEllipsis) {
      scrollIntoViewLeft(this.parentRef.nativeElement, e.target)
    }
  }
}
