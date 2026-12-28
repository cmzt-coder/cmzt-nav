// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.

import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { settings } from '@/core/store'
import type { IWebProps } from '@/core/types'
import { JumpService } from '@/core/services/jump'
import { HomeClockComponent } from '@/shared/home-clock/index.component'
import { SearchComponent } from '@/features/search/search/index.component'
import { NzTooltipModule } from 'ng-zorro-antd/tooltip'
import { FixbarComponent } from '@/shared/fixbar/index.component'
import { WebListComponent } from '@/features/navigation/web-list/index.component'
import { LogoComponent } from '@/shared/logo/logo.component'
import event from '@/core/utils/mitt'

@Component({
  standalone: true,
  imports: [
    CommonModule,
    SearchComponent,
    HomeClockComponent,
    NzTooltipModule,
    FixbarComponent,
    WebListComponent,
    LogoComponent,
  ],
  selector: 'app-shortcut',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export default class ShortcutComponent {
  readonly settings = settings()
  readonly shortcutThemeImage = settings().shortcutThemeImages?.[0]?.['src']
  dockList: IWebProps[] = []
  hoveredDockIndex: number | null = null

  private readonly updateDock = (dockList: unknown) => {
    this.dockList = dockList as IWebProps[]
  }

  constructor(public jumpService: JumpService) {
    event.on('DOCK_LIST', this.updateDock)
  }

  onDockPointer(event: PointerEvent, index: number) {
    if (event.pointerType === 'mouse') this.hoveredDockIndex = index
  }

  dockScale(index: number) {
    if (this.hoveredDockIndex === null) return 1
    return [1.4, 1.2, 1.04][Math.abs(this.hoveredDockIndex - index)] ?? 1
  }

  ngOnDestroy() {
    event.off('DOCK_LIST', this.updateDock)
  }

  trackByItemWeb(a: any, item: any) {
    return item.id
  }
}
