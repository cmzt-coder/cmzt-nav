;(() => {
  const forecast = [
    ['明天', '晴', '☀️', 8, 0],
    ['后天', '多云', '🌤️', 10, 2],
    ['第 3 天', '阴', '☁️', 9, 1],
  ]
  document.getElementById('weather-forecast').replaceChildren(
    ...forecast.map(([dayName, summary, symbol, max, min]) => {
      const day = document.createElement('div')
      day.className = 'weather-day'
      day.setAttribute('role', 'listitem')
      const label = document.createElement('span')
      label.textContent = dayName
      const icon = document.createElement('span')
      icon.setAttribute('role', 'img')
      icon.setAttribute('aria-label', summary)
      icon.textContent = symbol
      const range = document.createElement('strong')
      range.textContent = `${max}° / ${min}°`
      range.setAttribute('aria-label', `最高 ${max} 度，最低 ${min} 度`)
      day.append(label, icon, range)
      return day
    }),
  )
})()
