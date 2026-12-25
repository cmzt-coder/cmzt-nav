// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import {
  Component,
  Input,
  ViewChild,
  ElementRef,
  ViewChildren,
  QueryList,
  SimpleChanges,
} from '@angular/core'
import { CommonModule } from '@angular/common'
import type { INavThreeProp } from '@/core/types'
import { scrollIntoViewLeft } from '@/core/utils'
import { fromEvent, Subscription } from 'rxjs'
import { debounceTime } from 'rxjs/operators'

@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'app-class-tabs',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class ClassTabsComponent {
  @ViewChild('parent') parentElement!: ElementRef
  @ViewChild('anchor') anchorElement!: ElementRef
  @ViewChildren('item') items!: QueryList<ElementRef>
  @Input() data?: INavThreeProp[] = []
  @Input() selector: string = ''
  @Input() selectedGroupId: number | null = null

  activeIndex = 0
  private toolbarItems: HTMLElement[] = []
  private scrollSubscription: Subscription | null = null
  private disableScrollEvent = false

  private frame = 0

  ngOnChanges(changes: SimpleChanges) {
    if (!changes['data'] && !changes['selectedGroupId']) return
    cancelAnimationFrame(this.frame)
    this.frame = requestAnimationFrame(() => {
      this.getToolbarItems()
      const index =
        this.data?.findIndex((item) => item.id === this.selectedGroupId) ?? -1
      this.activeIndex = Math.max(0, index)
      this.scrollIntoViewTabs()
      this.setAnchorStyle()
      if (index >= 0) this.scrollIntoView('instant')
      this.scrollSubscription?.unsubscribe()
      this.scrollSubscription = fromEvent(this.getTarget(), 'scroll')
        .pipe(debounceTime(100))
        .subscribe(() => this.handleScroll())
    })
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.frame)
    this.scrollSubscription?.unsubscribe()
  }

  private getTarget() {
    return this.selector
      ? document.querySelector(this.selector) || window
      : window
  }

  private getToolbarItems() {
    this.toolbarItems = Array.from(
      document.querySelectorAll('.nav-wrapper'),
    ) as HTMLElement[]
  }

  private handleScroll() {
    if (this.disableScrollEvent) {
      this.disableScrollEvent = false
      return
    }
    if (this.toolbarItems.length === 0) {
      this.getToolbarItems()
    }
    const target = this.getTarget()
    const scrollY =
      target === window ? window.scrollY : (target as Element).scrollTop
    const scrollPosition =
      scrollY + this.parentElement.nativeElement.offsetHeight

    this.toolbarItems.forEach((item, index) => {
      const itemTop = item.offsetTop
      const itemBottom = itemTop + item.offsetHeight
      if (index === 0) {
        if (scrollPosition < itemTop) {
          this.updateActiveIndex(0)
        }
        return
      }
      if (scrollPosition >= itemTop && scrollPosition < itemBottom) {
        this.updateActiveIndex(index)
      }
    })
  }

  private updateActiveIndex(index: number) {
    if (this.activeIndex === index) return
    this.activeIndex = index
    this.scrollIntoViewTabs()
    this.setAnchorStyle()
  }

  private scrollIntoViewTabs() {
    const item = this.items?.get(this.activeIndex)?.nativeElement
    if (!item || !this.parentElement) return
    scrollIntoViewLeft(this.parentElement.nativeElement, item, {
      behavior: 'smooth',
    })
  }

  selectTab(index: number) {
    this.activeIndex = index
    this.scrollIntoViewTabs()
    this.setAnchorStyle()
    this.disableScrollEvent = true
    this.scrollIntoView()
  }

  private setAnchorStyle() {
    const anchorElement = this.anchorElement.nativeElement
    if (!anchorElement) return
    const el = this.items.toArray()[this.activeIndex]?.nativeElement
    if (!el) return
    const width = el.offsetWidth
    const left = el.offsetLeft
    anchorElement.style.width = `${width}px`
    anchorElement.style.left = `${left}px`
  }

  private scrollIntoView(behavior: ScrollBehavior = 'smooth') {
    const el = this.toolbarItems[this.activeIndex]
    if (el) {
      const offfsetTop = el.offsetTop
      const top = offfsetTop - this.parentElement.nativeElement.offsetHeight
      const target = this.getTarget()
      target.scrollTo({
        top,
        behavior,
      })
    }
  }
}
