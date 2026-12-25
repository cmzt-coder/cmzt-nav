// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from 'src/components/cmzt-icon/index.component'
import { Component, Input, ViewChild, ElementRef } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { CommonModule } from '@angular/common'
import { copyText, randomColor, randomInt } from 'src/utils'
import { parseHtmlWithContent, parseLoadingWithContent } from 'src/utils/utils'
import type { IWebProps, ICardType } from 'src/types'
import { SearchType } from 'src/components/search/types'
import { $t, isZhCN } from 'src/locale'
import { settings } from 'src/store'
import { JumpService } from 'src/services/jump'
import { NzRateModule } from 'ng-zorro-antd/rate'
import { LogoComponent } from 'src/components/logo/logo.component'
import { NzButtonModule } from 'ng-zorro-antd/button'
import { TagListComponent } from 'src/components/tag-list/index.component'
import { NzTooltipModule } from 'ng-zorro-antd/tooltip'
import { SafeHtmlPipe } from 'src/pipe/safeHtml.pipe'
import { CommonService } from 'src/services/common'
import { CODE_SYMBOL } from 'src/constants/symbol'
import { BreadcrumbComponent } from 'src/components/breadcrumb/index.component'

@Component({
  standalone: true,
  imports: [
    CmztIconComponent,
    FormsModule,
    CommonModule,
    NzRateModule,
    LogoComponent,
    NzButtonModule,
    TagListComponent,
    NzTooltipModule,
    SafeHtmlPipe,
    BreadcrumbComponent,
  ],
  selector: 'app-card',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class CardComponent {
  @Input() dataSource!: IWebProps
  @Input() cardStyle!: ICardType
  @Input() iconSize = 60
  @ViewChild('root', { static: false }) root!: ElementRef

  readonly $t = $t
  readonly settings = settings()
  copyUrlDone = false
  copyPathDone = false
  description = ''
  isCode = false
  isError = false
  backgroundColor = ''

  constructor(
    public commonService: CommonService,
    public readonly jumpService: JumpService,
  ) {}

  ngOnInit() {
    this.isCode = this.dataSource.desc?.[0] === CODE_SYMBOL
    this.description = parseLoadingWithContent(this.dataSource.desc)
    if (this.cardStyle === 'poster') {
      this.generateColor()
    }
  }

  ngAfterViewInit() {
    this.parseDescription()
  }

  private generateColor() {
    this.backgroundColor = `linear-gradient(${randomInt(
      360,
    )}deg, ${randomColor()} 0%, ${randomColor()} 100%)`
  }

  private parseDescription() {
    parseHtmlWithContent(this.root?.nativeElement, this.dataSource.desc)
  }

  async copyUrl(type: 1 | 2): Promise<void> {
    const { id, url } = this.dataSource
    let { href } = window.location
    href = href.split('?')[0]
    if (!href.endsWith('/')) {
      href = href + '/'
    }
    const pathUrl = `${href}?q=${id}&type=${SearchType.Id}`
    const isDone = await copyText(type === 1 ? pathUrl : url)
    if (isDone) {
      if (type === 1) {
        this.copyPathDone = isDone
      } else {
        this.copyUrlDone = isDone
      }
    }
  }

  copyMouseout(): void {
    this.copyUrlDone = false
    this.copyPathDone = false
  }

  get getRate(): string {
    if (this.cardStyle !== 'column') {
      return ''
    }
    const rate = Number(this.dataSource.rate ?? 0)
    return rate > 0 ? `${rate.toFixed(1)}${isZhCN() ? '分' : ''}` : ''
  }
}
