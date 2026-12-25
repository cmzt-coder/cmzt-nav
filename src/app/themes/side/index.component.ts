// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { $t } from '@/core/locale'
import { CommonService } from '@/core/services/common'
import { HomeWidgetsComponent } from '@/features/widgets/home-widgets/index.component'
import { SIDE_PIN_LIMIT } from '@/core/utils/home-pins'
import { SearchComponent } from '@/features/search/search/index.component'
import { NzSpinModule } from 'ng-zorro-antd/spin'
import { CardComponent } from '@/features/navigation/card/index.component'
import { NoDataComponent } from '@/shared/no-data/no-data.component'
import { FooterComponent } from '@/shared/footer/footer.component'
import { FixbarComponent } from '@/shared/fixbar/index.component'
import { SwiperComponent } from '@/shared/swiper/index.component'
import { ToolbarTitleWebComponent } from '@/shared/toolbar-title/index.component'
import { WebListComponent } from '@/features/navigation/web-list/index.component'
import { ClassTabsComponent } from '@/features/directory/class-tabs/index.component'
import { SidebarComponent } from '@/features/directory/sidebar/index.component'

@Component({
  standalone: true,
  imports: [
    CommonModule,
    WebListComponent,
    ToolbarTitleWebComponent,
    HomeWidgetsComponent,
    SearchComponent,
    NzSpinModule,
    CardComponent,
    NoDataComponent,
    FooterComponent,
    FixbarComponent,
    SwiperComponent,
    ClassTabsComponent,
    SidebarComponent,
  ],
  selector: 'app-side',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export default class SideComponent {
  readonly sidePinLimit = SIDE_PIN_LIMIT
  readonly $t = $t

  constructor(public commonService: CommonService) {}
}
