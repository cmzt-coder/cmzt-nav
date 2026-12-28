// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import { Component, effect, HostListener } from '@angular/core'
import { RouterLink } from '@angular/router'
import { CommonModule } from '@angular/common'
import { CommonService } from '@/core/services/common'
import { settings } from '@/core/store'
import { $t } from '@/core/locale'
import { STORAGE_KEY_MAP } from '@/core/constants'
import { isMobile, isDark } from '@/core/utils'
import { NzLayoutModule } from 'ng-zorro-antd/layout'
import event from '@/core/utils/mitt'

function getDefaultCollapsed(): boolean {
  if (isMobile()) {
    return false
  }
  const localCollapsed = localStorage.getItem(STORAGE_KEY_MAP.SIDE_COLLAPSED)
  if (localCollapsed) {
    return localCollapsed === 'true'
  }
  return settings().sideCollapsed
}

@Component({
  standalone: true,
  imports: [CmztIconComponent, CommonModule, NzLayoutModule, RouterLink],
  selector: 'app-sidebar',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
  providers: [],
})
export class SidebarComponent {
  readonly $t = $t
  isDark = isDark()
  isCollapsed = getDefaultCollapsed()
  openSidebar = false
  menuOpenId: number | null = null
  private readonly syncDark = (value: unknown) => {
    this.isDark = value as boolean
  }

  constructor(public commonService: CommonService) {
    effect(() => {
      const view = commonService.sideView()
      const root =
        view === 'category'
          ? commonService.sideCategory()?.root
          : view === 'overview'
            ? commonService.sideRoot()
            : null
      if (root) this.menuOpenId = root.id
    })
    event.on('EVENT_DARK', this.syncDark)
  }

  toggleMenu(id: number) {
    this.menuOpenId = this.menuOpenId === id ? null : id
  }

  openRoot(id: number, event: MouseEvent) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    this.menuOpenId = id
    if (this.isCollapsed && window.innerWidth >= 768) this.handleCollapsed()
    this.closeSidebar()
  }

  isCurrentChild(rootIndex: number, childIndex: number) {
    const selection = this.commonService.sideCategory()
    return (
      this.commonService.sideView() === 'category' &&
      selection?.oneIndex === rootIndex &&
      selection.twoIndex === childIndex
    )
  }

  @HostListener('document:keydown.escape')
  closeSidebar() {
    if (this.openSidebar) this.toggleSidebar(false)
  }

  @HostListener('window:resize')
  closeOnDesktop() {
    if (window.innerWidth >= 768) this.closeSidebar()
  }

  ngOnDestroy() {
    this.closeSidebar()
    event.off('EVENT_DARK', this.syncDark)
  }

  toggleSidebar(openSidebar?: boolean) {
    this.openSidebar = openSidebar ?? !this.openSidebar
    if (this.openSidebar) {
      document.body.classList.add('overflow-hidden')
    } else {
      document.body.classList.remove('overflow-hidden')
    }
  }

  handleCollapsed() {
    this.isCollapsed = !this.isCollapsed
    localStorage.setItem(
      STORAGE_KEY_MAP.SIDE_COLLAPSED,
      String(this.isCollapsed),
    )
    setTimeout(() => {
      event.emit('COMPONENT_CHECK_OVER')
    }, 300)
  }
}
