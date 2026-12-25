import { Component, provideZoneChangeDetection } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { provideAnimations } from '@angular/platform-browser/animations'
import { RouterOutlet, provideRouter } from '@angular/router'
import { NZ_I18N, zh_CN } from 'ng-zorro-antd/i18n'
import { provideNzIcons } from 'ng-zorro-antd/icon'
import {
  CloseOutline,
  DownOutline,
  LeftOutline,
  RightOutline,
  UpOutline,
} from '@ant-design/icons-angular/icons'
import { AdminComponent } from './admin.component'

@Component({
  selector: 'app-xiejiahe',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
class AdminRoot {}

export function bootstrapAdmin() {
  return bootstrapApplication(AdminRoot, {
    providers: [
      provideZoneChangeDetection({ eventCoalescing: true }),
      provideAnimations(),
      provideNzIcons([
        CloseOutline,
        DownOutline,
        LeftOutline,
        RightOutline,
        UpOutline,
      ]),
      { provide: NZ_I18N, useValue: zh_CN },
      provideRouter([
        { path: 'admin', pathMatch: 'full', redirectTo: 'admin/directory' },
        { path: 'admin/:page', component: AdminComponent },
      ]),
    ],
  })
}
