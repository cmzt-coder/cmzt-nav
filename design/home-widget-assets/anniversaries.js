(() => {
  const storageKey = 'cmzt.prototype.anniversaries.v1';
  const months = '正 二 三 四 五 六 七 八 九 十 十一 腊'.split(' ').map(m => m + '月');
  const days = '初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十'.split(' ');
  const seeds = [['张三',3,17],['李四',9,8],['王五',1,25],['赵六',6,12],['孙七',4,21],['周八',11,3],['吴九',7,19],['郑十',2,6],['陈十一',12,15]];
  const dayMs = 86400000;
  const chinaOffset = 8 * 3600000;
  const today = () => Math.floor((Date.now() + chinaOffset) / dayMs);
  const monthStarts = lunarMonths.map(([iso,, month]) => ({start:Date.parse(iso) / dayMs, month}));
  const el = id => document.getElementById('birthday-' + id);
  let entries = seeds.map(([person,month,day],index) => ({id:String(index),name:person+'生日',month,day,sample:true}));
  let editing = null;
  let managing = false;
  const status = text => { el('status').textContent = text; };
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(e => e && typeof e.id === 'string' && typeof e.name === 'string' && Number.isInteger(e.month) && months[e.month-1] && Number.isInteger(e.day) && days[e.day-1])) throw Error();
      const exampleNames = new Map(entries.map(({id, name}) => [id, name]));
      entries = parsed.map(entry => {
        const name = entry.sample === true ? exampleNames.get(entry.id) : undefined;
        return name && name !== entry.name ? {...entry, name} : entry;
      });
      if (entries.some((entry, index) => entry !== parsed[index])) {
        try { localStorage.setItem(storageKey, JSON.stringify(entries)); }
        catch { /* 存储不可写时，本次仍使用更新后的示例名称。 */ }
      }
    }
  } catch { status('无法读取已保存的数据，当前展示示例。'); }
  function occurrence(entry, current) {
    for (let i = 0; i < monthStarts.length - 1; i++) {
      const {start, month} = monthStarts[i];
      // 历表中闰月是负数，只选同名普通月的第一次生日。
      if (month !== entry.month) continue;
      const end = monthStarts[i+1].start;
      const when = Math.min(start + entry.day - 1, end - 1);
      if (when >= current) return when;
    }
    return Infinity;
  }
  function append(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  function resetEditor() {
    editing = null;
    el('form').reset();
    el('cancel').hidden = true;
    el('form').querySelector('[type=submit]').textContent = '添加';
  }
  function change(next) {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { status('保存失败，请允许浏览器使用本地存储后重试。'); return; }
    entries = next;
    resetEditor();
    status('已保存在当前浏览器。');
    render();
  }
  function render() {
    const current = today();
    const list = el('list');
    list.replaceChildren();
    if (!entries.length) append(list,'p','暂无纪念日，可在「管理纪念日」中添加。');
    const ordered = entries.map(entry => ({entry,when:occurrence(entry,current)})).sort((a,b) => a.when-b.when);
    for (const {entry,when} of ordered) {
      const row = append(list,'div',''); row.className = 'birthday-row';
      const info = append(row,'div','');
      append(info,'strong',entry.name).title = entry.name;
      const gregorian = Number.isFinite(when) ? new Date(when*dayMs).toISOString().slice(0,10) : '超出历表范围';
      append(info,'small',`农历${months[entry.month-1]}${days[entry.day-1]} · ${gregorian}${entry.sample?' · 示例':''}`);
      if (Number.isFinite(when)) append(row,'b',when===current?'今天':`${when-current} 天后`);
      if (managing) {
        const actions = append(row,'div',''); actions.className = 'birthday-actions';
        append(actions,'button','编辑').onclick = () => {
          editing = entry.id;
          el('name').value = entry.name;
          el('month').value = entry.month;
          el('day').value = entry.day;
          el('cancel').hidden = false;
          el('form').querySelector('[type=submit]').textContent = '保存';
          el('name').focus();
        };
        append(actions,'button','删除').onclick = () => {
          if (confirm(`删除「${entry.name}」？`)) change(entries.filter(e => e.id !== entry.id));
        };
      }
    }
  }
  for (const [index,label] of months.entries()) el('month').add(new Option(label,index+1));
  for (const [index,label] of days.entries()) el('day').add(new Option(label,index+1));
  el('manage').onclick = () => {
    managing = !managing;
    el('manage').setAttribute('aria-expanded',managing);
    el('manage').textContent = managing?'完成管理':'管理纪念日';
    el('panel').hidden = !managing;
    el('panel').parentElement.scrollTop = 0;
    el('list').scrollTop = 0;
    resetEditor();render();
  };
  el('cancel').onclick = resetEditor;
  el('form').onsubmit = event => {
    event.preventDefault();
    const name = el('name').value.trim();
    if (!name) { status('请填写纪念日名称。'); el('name').focus(); return; }
    const item = {id:editing ?? crypto.randomUUID(), name, month:Number(el('month').value), day:Number(el('day').value)};
    change(editing===null ? [...entries,item] : entries.map(e => e.id===editing ? item : e));
  };
  function refreshAtMidnight() {
    render();
    setTimeout(refreshAtMidnight, dayMs - (Date.now()+chinaOffset)%dayMs + 100);
  }
  document.addEventListener('visibilitychange', () => {if (!document.hidden) render()});
  refreshAtMidnight();
})();
