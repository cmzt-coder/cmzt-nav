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
import { $t } from '@/core/locale'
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
import { SideImagesComponent } from '@/shared/side-images/index.component'
import { scrollIntoViewLeft } from '@/core/utils'
import { SidebarComponent } from '@/features/directory/sidebar/index.component'
import type { INavThreeProp, INavProps } from '@/core/types'

@Component({
  standalone: true,
  imports: [
    CmztIconComponent,
    CommonModule,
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
    SidebarComponent,
  ],
  selector: 'app-side',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export default class SideComponent {
  @ViewChild('parentThree') parentThreeElement!: ElementRef
  @ViewChild('parent') parentElement!: ElementRef
  @ViewChildren('item') items!: QueryList<ElementRef>
  @ViewChildren('itemThree') itemsThree!: QueryList<ElementRef>

  readonly $t = $t

  constructor(public commonService: CommonService) {}

  get isEllipsis() {
    return this.commonService.settings().superOverType === 'ellipsis'
  }

  ngAfterViewInit() {
    if (this.isEllipsis) {
      this.commonService.getOverIndex('.topnav .over-item')
    } else {
      scrollIntoViewLeft(
        this.parentElement.nativeElement,
        this.items.toArray()[this.commonService.oneIndex].nativeElement,
        {
          behavior: 'auto',
        },
      )
    }

    scrollIntoViewLeft(
      this.parentThreeElement.nativeElement,
      this.itemsThree.toArray()[this.commonService.selectedThreeIndex]
        .nativeElement,
      { behavior: 'auto' },
    )
  }

  ngOnDestroy() {
    this.commonService.setOverIndex()
  }

  handleClickTop(e: any, data: INavProps) {
    if (!this.isEllipsis) {
      scrollIntoViewLeft(this.parentElement.nativeElement, e.target)
    }
    queueMicrotask(() => {
      this.commonService.handleClickClass(data.id)
    })
  }

  handleClickThree(e: any, data: INavThreeProp) {
    this.commonService.handleClickClass(data.id)
    scrollIntoViewLeft(this.parentThreeElement.nativeElement, e.target)
  }
}
