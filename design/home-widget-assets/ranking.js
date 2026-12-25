const sites = [
  ['Notion', 'https://www.notion.so/', 'notion.ico', 86, 297],
  ['Figma', 'https://www.figma.com/', 'figma.ico', 63, 432],
  ['MDN Web Docs', 'https://developer.mozilla.org/zh-CN/', 'mdn.png', 48, 185],
  ['少数派', 'https://sspai.com/', '', 31, 204],
  ['哔哩哔哩', 'https://www.bilibili.com/', 'bilibili.ico', 24, 156],
];
function drawRanking(period) {
  const key = 3 + period;
  const rows = [...sites].sort((a, b) => b[key] - a[key]);
  get('rank').innerHTML = rows.map(([name, url, icon], i) => {
    const count = rows[i][key];
    const mark = icon ? `<img src="home-widget-assets/${icon}" alt="">` : name[0];
    return `<li><span class="rank">${String(i + 1).padStart(2,'0')}</span>
      <a class="site-link" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${name}（在新标签页打开）">
        <span class="mark" aria-hidden="true">${mark}</span><span class="site">${name}<span class="track"><span class="bar" style="width:${100 * count / rows[0][key]}%"></span></span></span></a>
      <span class="count">${count}</span></li>`;
  }).join('');
  get('rank').querySelectorAll('img').forEach(img => {
    const fallback = () => img.parentElement.replaceChildren(img.closest('a').querySelector('.site').textContent[0]);
    img.onerror = fallback;
    if (img.complete && !img.naturalWidth) fallback();
  });
  document.querySelectorAll('[data-period]').forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.period) === period));
}
document.querySelectorAll('[data-period]').forEach(button => button.onclick = () => drawRanking(Number(button.dataset.period)));
drawRanking(0);
