// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Component, Input, ViewChild, ElementRef } from '@angular/core'
import type { IComponentItemProps } from '@/core/types'
import { SafeHtmlPipe } from '@/shared/pipes/safeHtml.pipe'
import { parseHtmlWithContent, parseLoadingWithContent } from '@/core/utils/utils'
import { component } from '@/core/store'

@Component({
  standalone: true,
  imports: [SafeHtmlPipe],
  selector: 'app-html',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class HTMLComponent {
  @Input() data!: IComponentItemProps
  @ViewChild('root', { static: false }) root!: ElementRef

  private parseDescriptionTimer: any
  readonly component = component()
  html = ''

  constructor() {}

  ngOnChanges() {
    this.init()
    this.parseDescription()
  }

  ngOnDestroy() {
    clearTimeout(this.parseDescriptionTimer)
  }

  private init() {
    this.html = parseLoadingWithContent(`!${this.data['html']}`)
  }

  private parseDescription() {
    clearTimeout(this.parseDescriptionTimer)
    this.parseDescriptionTimer = setTimeout(() => {
      parseHtmlWithContent(this.root?.nativeElement, `!${this.html}`)
    }, 300)
  }
}
