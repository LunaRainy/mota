const G = game(db),
  modal = $('modal'),
  board = $('board'),
  modes = ['休闲', '经典', '挑战'],
  stances = ['守势', '平衡', '强攻'];
let s,
  historyStack = [],
  hover = -1,
  face = 0,
  moving = 0,
  flame = null,
  queue = [],
  timer = 0,
  last = 0,
  leap = false,
  held = null,
  dirty = true,
  started = false;
const prefix = 'tidebell.3.',
  mem = {};
function read(k) {
  try {
    return localStorage.getItem(prefix + k) || mem[k];
  } catch {
    return mem[k];
  }
}
function write(k, v) {
  mem[k] = v;
  try {
    localStorage.setItem(prefix + k, v);
  } catch {
    alert('无法写入本地存储，本次仅保存在内存，请导出备份。');
  }
}
let prefs = { music: 22, fx: 32, speed: 115, anim: 250, damage: true, classic: true };
try {
  Object.assign(prefs, JSON.parse(read('prefs') || '{}'));
} catch {}
function save(k) {
  if (s) write(k, pack(s));
}
function restore(k) {
  try {
    resume(unpack(read(k)));
    toast('已读取 ' + k);
  } catch {
    alert('存档为空、损坏或版本不兼容');
  }
}
const esc = (t) =>
  String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const btn = (text, action, cls = '') =>
  '<button class="' + cls + '" onclick="' + action + '">' + text + '</button>';
function toast(text) {
  clearTimeout(timer);
  $('toast').classList.toggle('high', !!s && s.pos >= 9 * WIDTH);
  $('toast').textContent = text;
  timer = setTimeout(() => ($('toast').textContent = ''), text.length > 20 ? 2600 : 1300);
}
function closeBox() {
  modal.close();
  tune = started ? G.zone(s.f) + 1 : 0;
  queue = [];
  held = null;
}
function popup(title, html) {
  held = null;
  queue = [];
  modal.innerHTML = btn('×', 'closeBox()', 'close') + '<h2>' + title + '</h2>' + html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
modal.oncancel = closeBox;
const title = () => {
  closeBox();
  started = false;
  tune = 0;
  $('title').hidden = false;
  $('title').style.display = 'flex';
  $('play').hidden = true;
  $('menu').innerHTML =
    (read('自动') ? btn('继续旅程', "restore('自动')", 'primary') : '') +
    btn('新的旅程', 'newGame()', read('自动') ? '' : 'primary') +
    btn('读取存档', 'slots()') +
    btn('声音与设置', 'settings()');
};
function newGame() {
  popup(
    '选择航线',
    modes
      .map(
        (m, i) =>
          '<section>' +
          btn(m, 'begin(' + i + ')', i === 1 ? 'primary' : '') +
          ' ' +
          [
            '更多补给与引导，适合首次登塔',
            '有限库存，仔细衡量每场战斗',
            '药效降低，精英强化，部分敌人替换',
          ][i] +
          '</section>',
      )
      .join('') + '<p>新旅程将更新自动档。手动存档会保留。</p>',
  );
}
function begin(mode) {
  if (read('自动')) write('上次旅程', read('自动'));
  resume(G.start(mode));
  save('自动');
  popup(
    '锈港 · 最后一班船',
    '<p>钟声落下，弥迦家的门牌消失了。作为城里最后一名校音师，你决定追着声音，去停掉这口钟。</p><p>点击地格或用方向键移动。敌人脚下是预计损血。红晶加攻，靛晶加防。向左穿过三只史莱姆就能上楼。也可以先向右调查宝库。点星星或按 E 切换攻防姿态。</p>' +
      btn('进入干船坞', 'closeBox()', 'primary') +
      btn('玩法说明', 'help()'),
  );
}
function resume(state) {
  s = state;
  historyStack = [];
  face = s.f === 0 ? 3 : 0;
  flame = null;
  leap = false;
  started = true;
  closeBox();
  $('title').style.display = 'none';
  $('play').hidden = false;
  update();
  toast('');
  if (s.ending) ending();
}
const fmt = (t) =>
  Math.floor(t / 3600) +
  ':' +
  String(Math.floor(t / 60) % 60).padStart(2, '0') +
  ':' +
  String(t % 60).padStart(2, '0');
const floor = (f) => (f < 50 ? 'F' + String(f + 1).padStart(2, '0') : '潮下 ' + (f - 49));
function update() {
  dirty = true;
  const { a, d } = power(s),
    m = db.maps[s.f];
  $('head').textContent = modes[s.mode] + '　 ·　 ' + floor(s.f) + '　' + m.name;
  if (stone) return stoneHud(m, a, d);
  $('left').innerHTML =
    '<div class="row hide">' +
    icon('hero00', 'hero') +
    '<div><h3>弥迦</h3><small>校音师</small></div></div><hr>' +
    [
      ['hp', '生命', s.hp],
      ['w', '攻击', a],
      ['t', '防御', d],
      ['g', '金币', s.g],
    ]
      .map(
        ([k, t, v]) =>
          '<div class="stat">' +
          icon(k) +
          '<span class="hide">' +
          t +
          '</span><strong>' +
          v +
          '</strong></div>',
      )
      .join('') +
    '<hr><div class="keys">' +
    [...'ybrk'].map((k) => '<span>' + icon(k) + s[k] + '</span>').join('') +
    '</div><hr>' +
    '<div class="hide">' +
    icon('w') +
    '潮刃 +' +
    s.w +
    '<br>' +
    icon('t') +
    '船盾 +' +
    s.t +
    '<br><small>回声 ' +
    s.echo +
    ' / 5　' +
    (s.debt ? '契约中' : '自由身') +
    '</small></div>' +
    btn(stances[s.stance + 1] + '　⇄', 'stanceMenu()', 'active');
  $('right').innerHTML =
    '<div class="hide"><small>第 ' +
    (G.zone(s.f) + 1) +
    ' 章　/　' +
    db.zones[G.zone(s.f)] +
    '</small><h2>' +
    m.name +
    '</h2></div><p>' +
    m.hint +
    '</p><hr><nav>' +
    [
      ['图鉴', 'book()'],
      ['传送', 'travel()'],
      ['背包', 'bag()'],
      ['日志', 'logs()'],
      ['存档', 'slots()'],
      ['设置', 'settings()'],
      ['撤销', 'undo()'],
      ['说明', 'help()'],
    ]
      .map(([t, k]) => btn(t, k))
      .join('') +
    '</nav><hr><small class="teal hide">航行记录</small><div class="logs">' +
    s.log
      .slice(0, 10)
      .map((x) => '<div>' + esc(skinText(x)) + '</div>')
      .join('') +
    '</div>';
  $('foot').innerHTML =
    '<span>WASD 移动　 ·　 M 图鉴　 F 传送　 Z 撤销　 Q 存　 L 读</span><span id="detail">' +
    s.steps +
    ' 步　' +
    fmt(s.secs) +
    '</span>';
}
function stanceMenu() {
  popup(
    '调整钟摆',
    '<p>随时切换，效果持续到下次调整。</p>' +
      [-1, 0, 1]
        .map((v) => {
          let { a, d } = power({ ...s, stance: v });
          return (
            '<section>' +
            btn(stances[v + 1], 'doIt(-1,' + v + ')', v === s.stance ? 'active' : '') +
            ' 攻 ' +
            a +
            '　防 ' +
            d +
            '</section>'
          );
        })
        .join(''),
  );
}
function undo() {
  closeBox();
  if (historyStack.length) {
    const secs = s.secs;
    s = historyStack.pop();
    s.secs = secs;
    flame = null;
    update();
    tune = G.zone(s.f) + 1;
    save('自动');
    toast('已撤销');
  } else toast('暂无操作历史');
}
function doIt(i, opt) {
  closeBox();
  step(i, opt);
}
function step(i, opt) {
  const old = structuredClone(s),
    c = i < 0 ? '' : G.tile(s, i),
    e = G.enemy(s, c);
  try {
    const msg = G.act(s, [i, opt]);
    if (msg && i !== -1) write('事件前', pack(old));
    if (c === 'z' || c === 'Z' || c === 'q' || i === -2 || s.f !== old.f || c === '$' || c === 'n')
      write('决策前', pack(old));
    historyStack.push(old);
    if (historyStack.length > 180) historyStack.shift();
    if (s.f !== old.f) {
      queue = [];
      tune = G.zone(s.f) + 1;
      face = 0;
      fx('switch');
      hover = -1;
    } else if (i >= 0) {
      const d = i - old.pos;
      face = { [WIDTH]: 0, 1: 1, [-WIDTH]: 2, '-1': 3 }[d] ?? face;
      moving = performance.now() + prefs.speed;
      if (msg)
        flame = {
          i,
          duration: prefs.anim,
          until: performance.now() + prefs.anim,
          hit: !!e,
          loss: old.hp - s.hp,
          door: 'YBRK='.includes(c) ? c : null,
        };
      fx(e ? 'hit' : !msg ? 'step' : 'YBRK%'.includes(c) ? 'door' : '!'.includes(c) ? 'switch' : 'get');
    }
    if (msg || s.f !== old.f) {
      update();
      save('自动');
    } else dirty = true;
    if (s.ending) return ending();
    if (c === 'q' || c === 'z')
      popup(skinText(e.name), '<p>' + esc(msg) + '</p>' + btn('继续', 'closeBox()', 'primary'));
    else if (c === '$') shop(i);
    else if (c === 'n' && G.npc(s.f) === 5)
      popup(db.quests[G.zone(s.f)], '<p>' + db.requests[G.zone(s.f)][2] + '</p><em>' + msg + '</em>');
    else if (msg) toast(s.mode === 0 && s.f !== old.f ? msg + ' · ' + db.maps[s.f].hint : skinText(msg));
  } catch (err) {
    queue = [];
    held = null;
    fx('no');
    toast(err.message);
  }
}
function statEnemy(k) {
  const e = G.enemy(s, k),
    r = fight(s, e),
    cr = critical(s, e),
    num = (n) => (Number.isFinite(n) ? n : '—');
  return (
    '<section><b>' +
    icon('e' + G.zone(s.f) + k) +
    skinText(e.name) +
    '</b>　<small>' +
    e.rank +
    '</small>　<span class="' +
    (r.win ? 'teal' : 'bad') +
    '">' +
    (r.hit <= 0 ? '无法破防' : '损血 ' + r.loss) +
    '</span><br>生命 ' +
    e.hp +
    '　攻 ' +
    e.a +
    '　防 ' +
    e.d +
    '　金 +' +
    r.gold +
    '<br><em>' +
    abilities[e.skill] +
    '</em>' +
    (e.bells != null ? ' · 已停钟 ' + e.bells + '/2' : '') +
    (k === 'Z' ? ' · 每声回响减 2 攻、1 防、20 生命' : '') +
    '<br><small>出手 ' +
    num(r.turns) +
    ' 次　反击 ' +
    num(r.blows) +
    ' 刀　每刀 ' +
    r.per +
    '<br>下个攻临界 ' +
    num(cr.atk) +
    '　防临界 ' +
    num(cr.def) +
    '　攻 +1 省 ' +
    (cr.save ?? '—') +
    ' HP</small></section>'
  );
}
function book(all = false) {
  const keys = all
    ? Object.keys(db.foes)
        .filter((k) => +k[0] === G.zone(s.f))
        .map((k) => k[1])
    : [...new Set(Array.from({ length: CELLS }, (_, i) => G.tile(s, i)).filter((k) => G.enemy(s, k)))];
  popup(
    '怪物图鉴',
    btn(all ? '查看本层' : '本章全图鉴', 'book(' + !all + ')') +
      btn(prefs.damage ? '隐藏损血' : '显示损血', 'toggleDamage();book(' + all + ')') +
      (keys.map(statEnemy).join('') || '<p>本层已清空</p>'),
  );
}
function shop(i) {
  popup(
    '乌的行李箱 · ' + s.g + ' 金',
    '<p>每层每件限购一次。</p>' +
      db.shops
        .map(([name, key, v], j) => {
          const price = G.price(s, j),
            sold = s.flags['shop' + s.f + '_' + j];
          return (
            '<section>' +
            (sold
              ? '售罄'
              : s.g < price
                ? '还差 ' + (price - s.g) + ' 金'
                : btn(price + ' 金', 'doIt(' + i + ',' + j + ')')) +
            '　' +
            name +
            ' +' +
            (key === 'hp'
              ? Math.floor(v * (1 + 0.55 * G.zone(s.f)) * (s.mode === 0 ? 1.4 : s.mode === 2 ? 0.85 : 1))
              : v) +
            '</section>'
          );
        })
        .join(''),
  );
}
function previewStance(i, v) {
  if (v !== s.stance) step(-1, v);
  interact(i, true);
}
function interact(i, preview = false) {
  const c = G.tile(s, i),
    e = G.enemy(s, c);
  const yes = btn('确认', 'doIt(' + i + ')', 'primary');
  if (e) {
    let r = fight(s, e);
    if (!preview && r.win && !r.loss && !['z', 'Z', 'q'].includes(c)) return step(i);
    if ('zZq'.includes(c)) tune = 6;
    const actions =
      c === 'Z'
        ? ['守住钟塔', '敲碎潮心', '唤醒全城']
            .map((t, j) =>
              j === 2 && s.echo < 5 ? '需五声回响' : btn(t, 'doIt(' + i + ',' + (j + 1) + ')'),
            )
            .join('')
        : yes;
    popup(
      '战斗预演',
      statEnemy(c) +
        (r.win ? '<p>战后剩余 ' + (s.hp - r.loss) + ' 生命</p>' + actions : '<p>暂时无法取胜</p>') +
        '<p>切换姿态查看损血</p>' +
        [-1, 0, 1]
          .map((v) => {
            const b = fight({ ...s, stance: v }, e);
            return btn(
              stances[v + 1] + ' ' + (b.hit <= 0 ? '???' : '−' + b.loss),
              'previewStance(' + i + ',' + v + ')',
              v === s.stance ? 'active' : '',
            );
          })
          .join(''),
    );
  } else if (c === '$') shop(i);
  else if (c === 'n') {
    const t = G.npc(s.f),
      [name, line] = db.npcs[t];
    const z = G.zone(s.f),
      done = t === 5 ? s.flags['quest' + z] : s.debt;
    const words =
      t === 5
        ? db.requests[z][done ? 2 : 1]
        : t === 7 && done
          ? '契约还在。你每挥一次剑，我便替你把账记上一笔。'
          : line;
    popup(
      name + (t === 5 ? ' · ' + db.requests[z][0] : ''),
      '<p>' +
        icon('n' + t) +
        words +
        '</p>' +
        ([5, 7].includes(t) && !done
          ? btn(t === 5 ? '交还名牌' : '签订契约', 'doIt(' + i + ')', 'primary')
          : btn('告别', 'closeBox()')),
    );
  } else if ('YBRK%<>?'.includes(c)) {
    const desc = {
      '%': '破壁锤 ×1',
      '>': '上楼',
      '<': s.f === 0 ? '返回起点' : '下楼',
      '?': s.flags['portal' + G.zone(s.f)] ? '下潜' : '下潜 · 潮钥 ×1',
      K: '潮钥 ×1，换取琥珀瓶和 18 金',
    };
    popup(
      desc[c] || '开启门锁 · ' + db.items[c.toLowerCase()][0] + ' ×1',
      yes + ('<>?'.includes(c) ? btn('只经过', 'doIt(' + i + ",'pass')") : ''),
    );
  } else step(i);
}
function walkTo(i) {
  if (!started || s.ending || modal.open || i < 0 || i >= CELLS) return;
  if (leap) {
    leap = false;
    return step(-3, i);
  }
  const p = G.trail(s, i);
  if (!p) {
    if (G.tile(s, i) !== '#') toast('此处没有相通的路');
    return;
  }
  queue = p.length ? p : [i];
  tickMove();
}
function tickMove() {
  if (!queue.length) return;
  const i = queue.shift();
  if (!queue.length) interact(i);
  else if ('.<>?'.includes(G.tile(s, i))) step(i, 'pass');
  else if (db.items[G.tile(s, i)]) step(i);
  else queue = [];
  last = performance.now();
}
function cell(ev) {
  const r = board.getBoundingClientRect();
  return (
    Math.floor(((ev.clientX - r.left) / r.width) * WIDTH) +
    WIDTH * Math.floor(((ev.clientY - r.top) / r.height) * WIDTH)
  );
}
board.onpointerdown = (ev) => walkTo(cell(ev));
board.onpointermove = (ev) => {
  hover = cell(ev);
  dirty = true;
  const c = G.tile(s, hover),
    e = G.enemy(s, c);
  $('detail').textContent = e
    ? skinText(e.name) + '　攻 ' + e.a + '　防 ' + e.d
    : db.items[c]?.[0] ||
      {
        Y: '黄门 · 黄钥 ×1',
        B: '蓝门 · 蓝钥 ×1',
        R: '赤门 · 赤钥 ×1',
        K: '潮箱 · 潮钥 ×1',
        '!': '停钟',
        '?': '潮下入口',
        $: '商店',
        '%': '裂砖',
        '=': '潮闸',
        '>': '上楼',
        '<': '下楼',
        n: '交谈',
      }[c] ||
      '';
};
board.onpointerleave = () => {
  if (stone) $('detail').textContent = '';
  hover = -1;
  dirty = true;
};
const keys = {
  w: -WIDTH,
  a: -1,
  s: WIDTH,
  d: 1,
  arrowleft: -1,
  arrowright: 1,
  arrowup: -WIDTH,
  arrowdown: WIDTH,
};
window.onkeydown = (ev) => {
  if (!started || ev.repeat || modal.open || ev.ctrlKey || ev.altKey || ev.metaKey || s.ending) return;
  const k = ev.key.toLowerCase();
  if (keys[k]) {
    ev.preventDefault();
    held = k;
    queue = [];
    walkTo(s.pos + keys[k]);
    return;
  }
  const action = {
    m: () => book(),
    f: travel,
    z: undo,
    q: () => {
      save('快速');
      toast('快速存档成功');
    },
    l: () => restore('快速'),
    b: bag,
    e: stanceMenu,
    escape: settings,
    ' ': () => interact(s.pos),
  }[k];
  if (action) {
    ev.preventDefault();
    action();
  }
};
window.onkeyup = () => (held = null);
window.onblur = () => {
  held = null;
  queue = [];
};
window.onpagehide = () => {
  if (started) save('自动');
};
setInterval(() => {
  if (started && !document.hidden && !s.ending) s.secs++;
}, 1000);
let painted = 0;
function frame(t) {
  if (started) {
    if (!modal.open && t - last >= prefs.speed) {
      if (queue.length) tickMove();
      else if (held) walkTo(s.pos + keys[held]);
    }
    if (dirty || t - painted > 100 || (flame && t < flame.until)) {
      paint(board, G, s, t, prefs.damage, face, t < moving ? (s.steps % 2) + 1 : 0, hover, flame);
      painted = t;
      dirty = false;
    }
  }
  requestAnimationFrame(frame);
}
function floorSupplies(f) {
  const remaining = Array.from({ length: CELLS }, (_, i) => G.tile(s, i, f));
  const unspent = ['a', 'd', 'w', 't', '!', 's', 'k', 'c', 'K', '*', 'q', '$'].filter((k) =>
    remaining.includes(k),
  );
  return unspent
    .map((k) => {
      if (k === '$' && [0, 1].every((n) => s.flags['shop' + f + '_' + n])) return '';
      const quantity = remaining.filter((c) => c === k).length;
      const label = db.items[k]?.[0] || { '!': '铜钟', q: '隐主', K: '潮箱', $: '可强化' }[k];
      const sprite = k === '$' ? (stone ? 'vendor' : 'g') : k === 'q' ? 'e' + G.zone(f) + 'q' : k;
      return (
        '<span title="' +
        label +
        '" aria-label="' +
        label +
        '">' +
        icon(sprite) +
        (quantity > 1 ? quantity : '') +
        '</span>'
      );
    })
    .join('');
}
function travel() {
  popup(
    '潮汐盘 · 已抵达 ' + s.seen.length + ' 层',
    '<p>点楼层返回入口。右侧显示未取的宝物、未停的钟和仍可强化的店铺。</p>' +
      s.seen
        .slice()
        .sort((a, b) => a - b)
        .map((f) =>
          btn(
            '<span>' +
              floor(f) +
              ' ' +
              esc(db.maps[f].name) +
              '</span><small>' +
              floorSupplies(f) +
              '</small>',
            'doIt(-2,' + f + ')',
            'destination ' + (f === s.f ? 'active' : ''),
          ),
        )
        .join(''),
  );
  modal.querySelector('.destination.active')?.scrollIntoView({ block: 'nearest' });
}
function bag() {
  popup(
    '行囊与委托',
    '<p>' +
      icon('w') +
      '潮刃 ×' +
      s.w +
      '　' +
      icon('t') +
      '船盾 ×' +
      s.t +
      '　' +
      icon('s') +
      '名牌 ×' +
      s.tag +
      '</p><p>' +
      icon('p') +
      '破壁锤 ×' +
      s.p +
      ' · 触碰裂砖使用</p><p>' +
      icon('j') +
      '跃靴 ×' +
      s.j +
      ' · 越过一格非墙障碍，落在空地</p>' +
      (s.j ? btn('选择落点', "closeBox();leap=true;toast('点击两格外空地')") : '') +
      '<p>' +
      icon('c') +
      (s.charm ? '珍珠坠 · 每场额外伤害最多减 20' : '未获得珍珠坠') +
      '</p><p>' +
      (s.debt ? '钱商契约 · 防 −3，赏金 +50%' : '未签订契约') +
      '</p>' +
      db.quests
        .map(
          (t, i) =>
            '<section>' +
            t +
            '　<em>' +
            (s.flags['quest' + i]
              ? '已归还'
              : s.flags['tag' + i]
                ? '已取得'
                : '第 ' + (5 + i * 10) + ' 层') +
            '</em>　' +
            (s.flags['echo' + i] ? '回声已收' : '回声未收') +
            '</section>',
        )
        .join(''),
  );
}
function logs() {
  popup(
    '航行记录',
    '<p>' +
      db.maps[s.f].name +
      ' · ' +
      db.maps[s.f].hint +
      '</p>' +
      achievements() +
      s.log.map((t) => '<section>' + esc(skinText(t)) + '</section>').join(''),
  );
}
function achievements() {
  let badges = [
    s.kills >= 50 ? '扫荡者' : '',
    s.echo === 5 ? '众声合唱' : '',
    s.seen.length === 55 ? '全域测绘' : '',
    s.ending && s.loss < 8000 ? '惜血如金' : '',
    s.ending && s.steps < 7500 ? '疾行' : '',
    s.ending && !s.debt ? '自由之身' : '',
    s.ending && !s.spent ? '分文未花' : '',
  ].filter(Boolean);
  return (
    '<p>' +
    s.kills +
    ' 胜 · ' +
    s.steps +
    ' 步 · 损血 ' +
    s.loss +
    ' · ' +
    fmt(s.secs) +
    '</p><em>成就　' +
    (badges.join(' / ') || '暂无') +
    '</em>'
  );
}
function ending() {
  fx('win');
  const pts = Math.max(0, 40000 - s.steps * 2 - s.loss + s.echo * 1200 + s.g + 5000 * s.mode);
  let key = 'best' + s.mode,
    best = JSON.parse(read(key) || '{}');
  best = {
    loss: Math.min(best.loss ?? Infinity, s.loss),
    steps: Math.min(best.steps ?? Infinity, s.steps),
    score: Math.max(best.score || 0, pts),
  };
  write(key, JSON.stringify(best));
  popup(
    '终曲 · ' + modes[s.mode],
    '<p>' +
      db.endings[s.ending - 1] +
      '</p>' +
      achievements() +
      '<h2>评分　' +
      pts +
      '</h2><p>本难度纪录 · ' +
      best.score +
      ' 分 / 最少 ' +
      best.steps +
      ' 步 / 最低损血 ' +
      best.loss +
      '</p>' +
      btn('返回标题', 'title()', 'primary') +
      btn('撤销结局', 'undo()') +
      btn('存档', 'slots()'),
  );
}
function help() {
  popup(
    '校音师手册',
    (stone
      ? '<p>点楼层看提示，点星星切换姿态，卷轴记录击杀数。彩色数字依次表示黄、蓝、赤钥匙，持有潮钥时显示第四项。' +
        icon('book') +
        '图鉴　' +
        icon('fly') +
        '传送　' +
        icon('bag') +
        '背包　' +
        icon('save') +
        '存档　' +
        icon('load') +
        '读档　' +
        icon('gear') +
        '设置　' +
        icon('undo') +
        '撤销　' +
        icon('log') +
        '日志</p>'
      : '') +
      '<p>点击远处目标自动寻路，优先走空地，沿途可拾取物品。遇门或敌人会先停下。长按方向键或 WASD 连走，空格使用脚下楼梯。E 换姿态，B 背包，M 图鉴，F 传送，Z 撤销，Q 快存，L 快读。</p><p>战斗由你先手，每击扣除对方防御。击杀所需次数向上取整，敌人少打一次。生命必须严格大于总损失。特殊规则见图鉴。攻临界为减少一击所需总攻击，防临界为每刀归零所需总防御。</p><p>强攻以 3 防换 3 攻，守势反之。先拿宝石再清敌。每章第三、七层可停钟，第三层还控制本章潮闸。第十层须击败章主。楼梯可以只经过，传送免费。</p><p>在每章第五层归还名牌，或在第二层找潮钥。第六层的潮涡通往隐藏区域。全收集可开启第三结局。</p>' +
      ['a', 'd', 'w', 't', 'h', 'H', 's', 'k', 'p', 'j', 'c']
        .map((k) => icon(k) + db.items[k][0] + '　')
        .join('') +
      '<p>' +
      icon('!') +
      '铜钟　' +
      icon('?') +
      '潮涡　' +
      icon('*') +
      (stone ? '密匣　' + icon('vendor') + '商人</p>' : '密匣（带金币为商店）</p>'),
  );
}
function toggleDamage() {
  prefs.damage = !prefs.damage;
  write('prefs', JSON.stringify(prefs));
  dirty = true;
}
function switchStyle(value) {
  prefs.theme = value;
  write('prefs', JSON.stringify(prefs));
  setStyle(value);
  if (started) update();
  settings();
}
function settings() {
  popup(
    '设置',
    '<section>画风　' +
      btn('晴空石塔', "switchStyle('stone')", stone ? 'active' : '') +
      btn('经典地牢', 'switchStyle(true)', classic && !stone ? 'active' : '') +
      btn('夜港', 'switchStyle(false)', classic ? '' : 'active') +
      '</section>' +
      [
        ['music', '音乐', 0, 100],
        ['fx', '音效', 0, 100],
        ['speed', '每步间隔（毫秒）', 55, 320],
        ['anim', '反馈时长（0 关闭）', 0, 680],
      ]
        .map(
          ([k, t, min, max]) =>
            '<label>' +
            t +
            ' <output>' +
            prefs[k] +
            '</output><input type="range" min="' +
            min +
            '" max="' +
            max +
            '" value="' +
            prefs[k] +
            '" oninput="changePref(this,\'' +
            k +
            '\')"></label>',
        )
        .join('') +
      (started ? btn('撤销', 'closeBox();undo()') + btn('日志', 'logs()') : '') +
      btn('说明', 'help()') +
      btn(prefs.damage ? '隐藏损血' : '显示损血', 'toggleDamage();settings()') +
      (started ? btn('存档并回标题', "save('自动');title()") : '') +
      btn('完成', 'closeBox()', 'primary'),
  );
}
function changePref(el, k) {
  prefs[k] = +el.value;
  el.previousElementSibling.value = el.value;
  write('prefs', JSON.stringify(prefs));
}
function slots(readOnly = false) {
  popup(
    readOnly ? '读取存档' : '航海档案',
    btn('导入文件', "$('upload').click()") +
      (started ? btn('导出当前', 'downloadSave()') : '') +
      [
        '自动',
        '事件前',
        '决策前',
        '快速',
        '上次旅程',
        ...Array.from({ length: 10 }, (_, i) => '档位 ' + (i + 1)),
      ]
        .map((k, j) => {
          let state,
            desc = '空';
          if (read(k))
            try {
              state = unpack(read(k));
              desc =
                modes[state.mode] +
                ' ' +
                floor(state.f) +
                ' · HP ' +
                state.hp +
                ' 攻 ' +
                power(state).a +
                ' 防 ' +
                power(state).d +
                ' · ' +
                fmt(state.secs);
            } catch {
              desc = '损坏';
            }
          return (
            '<section><b>' +
            k +
            '</b>　' +
            (started && !readOnly && (j === 3 || j >= 5) ? btn('保存', "manual('" + k + "')") : '') +
            (state ? btn('读取', "restore('" + k + "')") : '') +
            '<br><small>' +
            desc +
            '</small></section>'
          );
        })
        .join(''),
  );
}
function manual(k) {
  if (!read(k) || confirm('覆盖 ' + k + '？')) {
    save(k);
    slots();
  }
}
function downloadSave() {
  const a = document.createElement('a');
  a.download = '潮钟塔-' + floor(s.f) + '.json';
  a.href = URL.createObjectURL(new Blob([pack(s)], { type: 'application/json' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
$('upload').onchange = async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  try {
    const state = unpack(await f.text());
    resume(state);
    save('自动');
  } catch (err) {
    alert(err.message.includes('1.2') ? err.message : '文件无效或已损坏');
  }
  ev.target.value = '';
};
sheet.onload = async () => {
  await Promise.all([harbor.decode(), pose.decode(), fieldSheet.decode()]);
  setStyle(prefs.theme ?? (prefs.classic ? 'stone' : false));
  title();
  requestAnimationFrame(frame);
};
