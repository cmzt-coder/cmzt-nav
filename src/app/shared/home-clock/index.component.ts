import { Component, HostListener, signal } from '@angular/core'
import { $t } from '@/core/locale'
import { getDateTime } from '@/core/utils'

@Component({
  standalone: true,
  selector: 'app-home-clock',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class HomeClockComponent {
  readonly $t = $t
  readonly clock = signal(getDateTime())
  private timer?: number

  ngOnInit() {
    this.updateClock()
  }

  @HostListener('document:visibilitychange')
  updateClock() {
    window.clearTimeout(this.timer)
    if (document.hidden) return
    this.clock.set(getDateTime())
    this.timer = window.setTimeout(() => this.updateClock(), 1000)
  }

  ngOnDestroy() {
    window.clearTimeout(this.timer)
  }
}
