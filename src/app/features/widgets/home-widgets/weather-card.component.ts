import { Component, DestroyRef, inject, signal } from '@angular/core'
import { loadForecast, loadLocation } from './weather-api'
import { weatherSource } from './weather'

@Component({
  standalone: true,
  selector: 'section[appWeatherCard]',
  templateUrl: './weather-card.component.html',
  styleUrl: './weather-card.component.scss',
})
export class WeatherCardComponent {
  private readonly abort = new AbortController()
  readonly source = weatherSource
  readonly location = signal('未定位')
  readonly locationNote = signal('')
  readonly localBoundary = signal(false)
  readonly weather = signal<Awaited<ReturnType<typeof loadForecast>> | null>(
    null,
  )
  readonly status = signal<
    'idle' | 'loading' | 'location-error' | 'weather-error' | 'ready'
  >('idle')
  readonly forecastDays = ['明天', '后天', '第 3 天']

  constructor() {
    inject(DestroyRef).onDestroy(() => this.abort.abort())
  }

  enable() {
    if (this.status() === 'loading') return
    this.status.set('loading')
    this.location.set('正在定位…')
    this.locationNote.set('')
    this.localBoundary.set(false)
    if (!window.isSecureContext || !navigator.geolocation) {
      this.locationFailed()
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => void this.update(coords),
      () => this.locationFailed(),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    )
  }

  private locationFailed() {
    if (this.abort.signal.aborted) return
    this.location.set('位置不可用')
    this.status.set('location-error')
  }

  private async update(coords: GeolocationCoordinates) {
    const signal = this.abort.signal
    if (signal.aborted) return
    const [location, weather] = await Promise.allSettled([
      loadLocation(coords, signal),
      loadForecast(coords, signal),
    ])
    if (signal.aborted) return
    const place = location.status === 'fulfilled' ? location.value : null
    this.location.set(place?.label || '位置名称不可用')
    this.locationNote.set(place?.note ?? '')
    this.localBoundary.set(place?.localBoundary ?? false)
    if (weather.status === 'fulfilled') {
      this.weather.set(weather.value)
      this.status.set('ready')
    } else {
      this.status.set('weather-error')
    }
  }
}
