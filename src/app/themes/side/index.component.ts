// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  ViewChild,
} from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ActivatedRoute, RouterLink } from '@angular/router'
import { CommonModule } from '@angular/common'
import { $t, isZhCN } from '@/core/locale'
import { CommonService } from '@/core/services/common'
import { HomeWidgetsComponent } from '@/features/widgets/home-widgets/index.component'
import { SIDE_PIN_LIMIT } from '@/core/utils/home-pins'
import { HomeClockComponent } from '@/shared/home-clock/index.component'
import { SearchComponent } from '@/features/search/search/index.component'
import { CardComponent } from '@/features/navigation/card/index.component'
import { NoDataComponent } from '@/shared/no-data/no-data.component'
import { FixbarComponent } from '@/shared/fixbar/index.component'
import { SwiperComponent } from '@/shared/swiper/index.component'
import { ToolbarTitleWebComponent } from '@/shared/toolbar-title/index.component'
import { WebListComponent } from '@/features/navigation/web-list/index.component'
import { ClassTabsComponent } from '@/features/directory/class-tabs/index.component'
import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import { SidebarComponent } from '@/features/directory/sidebar/index.component'

import { getSideOverviewCards } from './overview-cards'

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    WebListComponent,
    ToolbarTitleWebComponent,
    HomeWidgetsComponent,
    SearchComponent,
    HomeClockComponent,
    CardComponent,
    NoDataComponent,
    FixbarComponent,
    SwiperComponent,
    ClassTabsComponent,
    SidebarComponent,
    CmztIconComponent,
  ],
  selector: 'app-side',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export default class SideComponent {
  readonly sidePinLimit = SIDE_PIN_LIMIT
  readonly $t = $t
  readonly commonService = inject(CommonService)
  private readonly injector = inject(Injector)
  @ViewChild(SearchComponent) private search?: SearchComponent
  readonly siteCount = computed(() =>
    this.commonService
      .currentList()
      .reduce((total, group) => total + group.nav.length, 0),
  )

  readonly overviewCards = computed(() => {
    const root = this.commonService.sideRoot()
    if (this.commonService.sideView() !== 'overview' || !root) return []
    return getSideOverviewCards(root, isZhCN()).map(({ id, title, count, description }) => ({
      id,
      title,
      count,
      summary: description.kind === 'custom'
        ? description.text
        : description.kind === 'empty'
          ? $t('_subcategoryEmptyDescription')
          : $t(
              description.kind === 'groups' ? '_subcategoryGroups' : '_subcategoryExamples',
              { names: description.names.join(isZhCN() ? '、' : ', ') },
            ),
    }))
  })

  constructor() {
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (
          this.commonService.sideView() === 'category' ||
          this.commonService.sideView() === 'overview'
        )
          this.search?.closeAi(false)
        afterNextRender(
          () => {
            // 旧分类链接可指向某个组；其定位由分类标签组件负责。
            const view = this.commonService.sideView()
            if (
              view !== 'category' ||
              this.commonService.sideCategory()?.groupId == null ||
              this.commonService.currentList().length < 2
            )
              window.scrollTo({ top: 0, behavior: 'instant' })
            if (view === 'category' || view === 'overview')
              document
                .getElementById('side-directory-title')
                ?.focus({ preventScroll: true })
          },
          { injector: this.injector },
        )
      })
  }
}
