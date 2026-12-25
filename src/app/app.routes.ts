import { Routes } from '@angular/router'
import LightComponent from '@/themes/light/index.component'
import SuperComponent from '@/themes/super/index.component'
import SimComponent from '@/themes/sim/index.component'
import SideComponent from '@/themes/side/index.component'
import ShortcutComponent from '@/themes/shortcut/index.component'
import MobileComponent from '@/themes/mobile/index.component'
import { getDefaultTheme } from '@/core/utils'

export const routes: Routes = [
  {
    path: 'sim',
    component: SimComponent,
    data: {},
  },
  {
    path: 'super',
    component: SuperComponent,
    data: {},
  },
  {
    path: 'side',
    component: SideComponent,
    data: {},
  },
  {
    path: 'shortcut',
    component: ShortcutComponent,
    data: {},
  },

  {
    path: 'light',
    component: LightComponent,
    data: {
      data: {},
    },
  },
  {
    path: 'app',
    component: MobileComponent,
    data: {},
  },
]

const defaultTheme = getDefaultTheme().toLowerCase()
const fallback = routes.find((route) => route.path === defaultTheme)
routes.push({ ...fallback, path: '**', component: fallback?.component ?? LightComponent })
