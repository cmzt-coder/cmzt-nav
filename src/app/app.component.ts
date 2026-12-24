// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import {
  Router,
  ActivatedRoute,
  NavigationEnd,
  RouterOutlet,
} from '@angular/router'
import { queryString, setLocation, isMobile } from '../utils'
import { en_US, NzI18nService, zh_CN } from 'ng-zorro-antd/i18n'
import { getLocale } from 'src/locale'
import { settings } from 'src/store'
import { NzMessageService } from 'ng-zorro-antd/message'
import { NzNotificationService } from 'ng-zorro-antd/notification'
import { NzSpinModule } from 'ng-zorro-antd/spin'
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal'
import { getNavs } from 'src/utils/web'
import { IconGitComponent } from 'src/components/icon-git/icon-git.component'
import { $t } from 'src/locale'
import event from 'src/utils/mitt'
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker'
import { filter } from 'rxjs/operators'

@Component({
  standalone: true,
  imports: [
    NzSpinModule,
    IconGitComponent,
    RouterOutlet,
    CommonModule,
    NzModalModule,
  ],
  selector: 'app-xiejiahe',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  fetchIng = true

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private i18n: NzI18nService,
    private message: NzMessageService,
    private notification: NzNotificationService,
    private modal: NzModalService,
    private swUpdate: SwUpdate,
  ) {
    this.registerEvents()
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.updateDocumentTitle()
      }
    })
    this.setupSwUpdate()
  }

  private setupSwUpdate() {
    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(
          filter(
            (evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY',
          ),
        )
        .subscribe((evt) => {
          this.swUpdate.activateUpdate()
          this.modal.confirm({
            nzTitle: `${$t('_avaUpdate')} ${evt.latestVersion.hash.slice(0, 10)}`,
            nzContent: $t('_canNewVer'),
            nzOkText: $t('_nowUpdate'),
            nzCancelText: $t('_later'),
            nzOnOk: async () => {
              try {
                await this.swUpdate.activateUpdate()
                window.location.reload()
              } catch (error) {
                this.message.error(`${$t('_updateFailed')} ${error}`)
              }
            },
          })
        })
    }
  }

  private registerEvents() {
    event.on('MESSAGE', (props: any) => {
      // @ts-ignore
      this.message[props.type](props.content)
    })

    event.on('NOTIFICATION', (props: any) => {
      this.notification.create(
        props.type,
        props.title,
        props.content,
        props.config,
      )
    })

    event.on('MODAL', (config: any) => {
      this.modal.create({ ...config })
    })
  }

  private updateDocumentTitle() {
    const url = this.router.url.split('?')[0].slice(1)
    const theme = (url === '' ? settings().theme : url).toLowerCase()
    const title = settings()[`${theme}DocTitle`]
    document.title = title || window.__TITLE__ || settings().title
  }

  ngOnInit() {
    this.goRoute()
    this.activatedRoute.queryParams.subscribe(setLocation)
    this.setLocale()
    this.loadNavs()
  }

  private loadNavs() {
    // 本地只读版本只加载静态快照，不请求或写回任何远端仓库。
    getNavs().finally(() => {
      this.fetchIng = false
    })
  }

  private setLocale() {
    if (getLocale() === 'zh-CN') {
      this.i18n.setLocale(zh_CN)
    } else {
      this.i18n.setLocale(en_US)
    }
  }

  private goRoute() {
    // is App
    const { appTheme } = settings()
    if (appTheme !== 'Current' && isMobile()) {
      const url = (this.router.url.split('?')[0] || '').toLowerCase()
      const { id, q } = queryString()
      const queryParams = { id, q }
      const path = '/' + String(appTheme).toLowerCase()

      if (!url.includes(path)) {
        this.router.navigate([path], { queryParams })
      }
    }
  }
}
