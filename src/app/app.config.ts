import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core'
import { registerLocaleData } from '@angular/common'
import zh from '@angular/common/locales/zh'
import { provideRouter, withHashLocation } from '@angular/router'
import { provideNzIcons } from 'ng-zorro-antd/icon'
import { IconDefinition } from '@ant-design/icons-angular'
import { routes } from './app.routes'
import {
  CheckOutline,
  CopyOutline,
  ShareAltOutline,
  EllipsisOutline,
  LoadingOutline,
  UploadOutline,
  MinusOutline,
  PlusOutline,
  StopOutline,
  MenuFoldOutline,
  MenuUnfoldOutline,
  DoubleRightOutline,
  DoubleLeftOutline,
} from '@ant-design/icons-angular/icons'
import { provideAnimations } from '@angular/platform-browser/animations'
import { NZ_I18N } from 'ng-zorro-antd/i18n'
import { zh_CN } from 'ng-zorro-antd/i18n'
import { provideServiceWorker } from '@angular/service-worker'
import { isMobile } from '@/core/utils'
import { unregisterServiceWorkers } from '@/core/utils/sw'

registerLocaleData(zh)

const icons: IconDefinition[] = [
  CheckOutline,
  CopyOutline,
  ShareAltOutline,
  EllipsisOutline,
  LoadingOutline,
  UploadOutline,
  MinusOutline,
  PlusOutline,
  StopOutline,
  MenuFoldOutline,
  MenuUnfoldOutline,
  DoubleRightOutline,
  DoubleLeftOutline,
]

const isPhone = isMobile()
const pwaEnable =
  window.__PWA_ENABLE__ && location.protocol === 'https:' ? isPhone : false

if (!pwaEnable && isPhone) {
  unregisterServiceWorkers()
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideNzIcons(icons),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withHashLocation()),
    provideAnimations(),
    { provide: NZ_I18N, useValue: zh_CN },
    provideServiceWorker('ngsw-worker.js', {
      enabled: pwaEnable,
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
}
