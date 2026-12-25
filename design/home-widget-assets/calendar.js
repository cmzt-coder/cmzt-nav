const get = id => document.getElementById(id);
const lunar = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Shanghai'});
const solarNames = '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ');
const animals = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
const numbers = '一二三四五六七八九十';
const modes = ['日','月','年'];
let mode = 0;
let date = new Date();
function lunarInfo(d) {
  // 以选中的公历年月日查询北京时间正午，避免浏览器所在时区挪动一天。
  const noon = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 4);
  let parts;
  if (d.getFullYear() >= 2022 && d.getFullYear() <= 2032) {
    const iso = new Date(noon).toISOString().slice(0, 10);
    const [start, year, month] = lunarMonths.findLast(([first]) => first <= iso);
    const months = '正 二 三 四 五 六 七 八 九 十 十一 腊'.split(' ');
    parts = {
      relatedYear: year,
      yearName: '甲乙丙丁戊己庚辛壬癸'[(year - 4) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(year - 4) % 12],
      month: (month < 0 ? '闰' : '') + months[Math.abs(month) - 1] + '月',
      day: Math.floor((noon - Date.parse(start)) / 86400000) + 1,
    };
  } else {
    parts = Object.fromEntries(lunar.formatToParts(noon).map(p => [p.type,p.value]));
  }
  const day = Number(parts.day);
  const name = day === 20 ? '二十' : day === 30 ? '三十' : ['初','十','廿'][Math.floor((day-1)/10)] + numbers[(day-1)%10];
  return {date:parts.month + name, year:parts.yearName, animal:animals[(Number(parts.relatedYear)-4)%12]};
}
function solarText() {
  const year = date.getFullYear(), month = date.getMonth();
  if (!termDays[year]) return '该年份暂无节气资料';
  for (let i = month * 2; i <= 24; i++) {
    const y = year + Math.floor(i / 24), index = i % 24;
    if (!termDays[y]) break;
    const m = Math.floor(index / 2), day = termDays[y][index];
    if (i < 24 && m === month && day < date.getDate()) continue;
    const isToday = y === year && m === month && day === date.getDate();
    return isToday ? `今日节气 · ${solarNames[index]}` : `下个节气 · ${solarNames[index]}　${m+1}月${day}日`;
  }
  return '下一年节气资料待补充';
}
function dayView() {
  const info = lunarInfo(date);
  return `<h3>${date.getFullYear()} 年 ${date.getMonth()+1} 月</h3><div class="almanac"><b>${date.getDate()}</b>${date.toLocaleDateString('zh-CN',{weekday:'long'})}</div><p>农历${info.date} · ${info.year}${info.animal}年</p><p class="term">${solarText()}</p>`;
}
function monthView() {
  const y = date.getFullYear(), m = date.getMonth();
  const offset = (new Date(y,m,1).getDay()+6)%7;
  const cells = Array.from({length:42}, (_,i) => {
    const d = new Date(y,m,1+i-offset);
    const current = d.toDateString() === new Date().toDateString();
    return `<button data-day="${1+i-offset}" class="${current?'today':d.getMonth()!==m?'other':''}" ${current?'aria-current="date"':''} aria-label="${d.toLocaleDateString('zh-CN')}">${d.getDate()}</button>`;
  });
  return `<h3>${y} 年 ${m+1} 月</h3><div class="grid week">${[...'一二三四五六日'].map(v=>`<span>${v}</span>`).join('')}</div><div class="grid">${cells.join('')}</div>`;
}
function yearView() {
  const year = date.getFullYear();
  // 公历年横跨两个农历年，用当年春节后的年名标注。
  const info = lunarInfo(new Date(year,6,1));
  const months = Array.from({length:12},(_,i)=>`<button data-month="${i}">${i+1} 月</button>`);
  return `<h3>${year} 年</h3><div class="almanac">春节起 · ${info.year}年　生肖${info.animal}</div><div class="months">${months.join('')}</div>`;
}
function render(direction=0) {
  get('mode').textContent = modes[mode]+'视图';
  get('calendar-title').setAttribute('aria-label',`日历，${modes[mode]}视图，切换至${modes[(mode+1)%3]}视图`);
  get('prev').setAttribute('aria-label','上一'+modes[mode]);
  get('next').setAttribute('aria-label','下一'+modes[mode]);
  const sheet = get('sheet');
  sheet.innerHTML = [dayView,monthView,yearView][mode]();
  if (direction && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sheet.getAnimations().forEach(a => a.cancel());
    sheet.animate([{transform:`translateX(${direction*25}%)`,opacity:.35},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'});
  }
}
function move(direction) {
  if (!mode) date.setDate(date.getDate()+direction);
  else {
    const day = date.getDate();
    date.setDate(1);
    if (mode === 1) date.setMonth(date.getMonth()+direction);
    else date.setFullYear(date.getFullYear()+direction);
    date.setDate(Math.min(day,new Date(date.getFullYear(),date.getMonth()+1,0).getDate()));
  }
  render(direction);
}
get('calendar-title').onclick = () => {mode=(mode+1)%3;render(1)};
get('prev').onclick = () => move(-1);
get('next').onclick = () => move(1);
get('reset').onclick = () => {date=new Date();mode=0;render()};
const viewport = get('viewport');
viewport.onkeydown = e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();viewport.focus();move(e.key==='ArrowLeft'?-1:1);
};
let start, suppressClick=false;
viewport.onpointerdown = e => {if(e.isPrimary){start=[e.clientX,e.clientY];suppressClick=false}};
viewport.onpointercancel = () => {start=null};
viewport.onpointerup = e => {
  if (!start || !e.isPrimary) return;
  const dx=e.clientX-start[0], dy=e.clientY-start[1];start=null;
  if (Math.abs(dx)>42 && Math.abs(dx)>1.4*Math.abs(dy)) {suppressClick=true;move(dx<0?1:-1)}
};
viewport.onclick = e => {
  if(suppressClick){suppressClick=false;return}
  const button = e.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-month')) {date.setDate(1);date.setMonth(+button.dataset.month);mode=1}
  else {date.setDate(+button.dataset.day);mode=0}
  viewport.focus();render(1);
};
render();
