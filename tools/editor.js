let G = game(db),
  f = 0,
  brush = '#',
  undoList = [],
  redoList = [],
  anchor,
  clip = [],
  test = null,
  rec,
  at = 0,
  interval;
const map = $('map'),
  info = (t) => ($('info').textContent = t),
  out = (t) => ($('results').textContent = t);
const select = (id, opts) =>
  $(id).replaceChildren(...Object.entries(opts).map(([k, v]) => new Option(v, k)));
const categories = {
  maps: '关卡',
  foes: '怪物',
  items: '道具',
  shops: '商店',
  npcs: '人物',
  chapters: '章节事件',
  secrets: '密匣事件',
  quests: '委托',
  requests: '支线对白',
  echoes: '回声事件',
  endings: '结局',
};
const category = () => $('category').value;
const mode = () => $('difficulty').selectedIndex;
function fields() {
  const k = category();
  select(
    'id',
    Object.fromEntries(Object.entries(db[k]).map(([id, o]) => [id, id + '　' + (o.name || o[0] || '')])),
  );
  if (k === 'maps') $('id').value = f;
  edit();
}
function edit() {
  $('raw').value = JSON.stringify(db[category()][$('id').value], null, 2);
}
function safe(fn) {
  try {
    fn();
  } catch (e) {
    out(e.message);
    stop();
  }
}
function applyEdit() {
  safe(() => {
    const val = JSON.parse($('raw').value),
      k = category(),
      id = $('id').value;
    if (k === 'maps') checkMap(val);
    if (k === 'foes' && (!abilities[val.skill] || ![val.hp, val.a, val.d, val.g].every(Number.isFinite)))
      throw Error('检查技能和数值');
    change(() => {
      db[k][id] = val;
    });
    info('修改已应用');
  });
}
function checkMap(m) {
  if (
    !m.rows ||
    m.rows.length !== WIDTH ||
    m.rows.some((row) => typeof row !== 'string' || row.length !== WIDTH)
  )
    throw Error('地图必须有 13 行 13 列');
}
function refresh() {
  G = game(db);
  select(
    'floor',
    db.maps.map((m, i) => i + 1 + ' · ' + m.name),
  );
  $('floor').value = f;
  fields();
  palette();
  resetView();
}
function replaceDB(x) {
  Object.assign(db, structuredClone(x));
  refresh();
}
function change(fn) {
  undoList.push(structuredClone(db));
  redoList = [];
  fn();
  refresh();
}
function back() {
  if (undoList.length) {
    redoList.push(structuredClone(db));
    replaceDB(undoList.pop());
  }
}
function forward() {
  if (redoList.length) {
    undoList.push(structuredClone(db));
    replaceDB(redoList.pop());
  }
}
function choose(v) {
  brush = v;
  anchor = null;
  info(v === 'copy' ? '点击矩形两个角' : v === 'paste' ? '点击目标左上角' : '左键绘制 ' + v + '，右键擦除');
  palette();
}
function palette() {
  const names = {
    '#': '墙',
    '.': '擦除',
    '<': '入口',
    '>': '出口',
    '!': '铜钟',
    '=': '闸',
    '?': '潮涡',
    n: '人物',
    $: '商店',
    '%': '裂砖',
    Y: '黄门',
    B: '蓝门',
    R: '赤门',
    K: '潮箱',
  };
  for (const [k, item] of Object.entries(db.items)) names[k] = item[0];
  for (const [k, e] of Object.entries(db.foes)) if (+k[0] === G.zone(f)) names[k[1]] = skinText(e.name);
  $('tools').replaceChildren(
    ...Object.entries(names).map(([k, n]) => {
      const b = document.createElement('button');
      b.textContent = n;
      b.onclick = () => choose(k);
      if (brush === k) b.className = 'active';
      return b;
    }),
  );
}
function draw() {
  const s = test || G.start(1, f);
  safe(() => paint(map, G, s, 0, !!test, test ? 0 : -1, 0, test ? -1 : s.pos));
  $('state').textContent = test ? JSON.stringify(test, null, 1) : db.maps[f].hint;
}
map.oncontextmenu = (e) => e.preventDefault();
map.onpointerdown = (e) => {
  const r = map.getBoundingClientRect(),
    x = Math.floor(((e.clientX - r.left) / r.width) * WIDTH),
    y = Math.floor(((e.clientY - r.top) / r.height) * WIDTH),
    i = x + WIDTH * y;
  if (test) return tryStep(i);
  const rows = db.maps[f].rows;
  if (e.button !== 2 && brush === 'copy') {
    if (!anchor) {
      anchor = [x, y];
      info('已选第一个角 ' + x + ',' + y);
      return;
    }
    const [a, b] = anchor;
    clip = rows
      .slice(Math.min(y, b), Math.max(y, b) + 1)
      .map((line) => line.slice(Math.min(x, a), Math.max(x, a) + 1));
    choose('paste');
    return;
  }
  const cells = e.button === 2 ? ['.'] : brush === 'paste' ? clip : [brush];
  change(() =>
    cells.forEach((line, j) => {
      if (y + j < WIDTH)
        rows[y + j] = (rows[y + j].slice(0, x) + line + rows[y + j].slice(x + line.length)).slice(0, WIDTH);
    }),
  );
};
function stop() {
  clearInterval(interval);
  interval = null;
}
function resetView() {
  stop();
  test = null;
  $('testbar').replaceChildren();
  draw();
}
function openTest() {
  resetView();
  test = G.start(mode(), f);
  Object.assign(test, {
    a: 14 + G.zone(f) * 37 + (f % 10) * 3,
    d: 9 + G.zone(f) * 37 + (f % 10) * 3,
    hp: 5000,
    g: 500,
    y: 4,
    b: 4,
    r: 4,
    k: 4,
    p: 4,
  });
  for (let i = 0; i < 5; i++) if (10 * i + 2 < f) test.flags['bell' + (10 * i + 2)] = 1;
  info('沙盒资源 · 点击目的地，结局选破晓，商店默认锻刃。');
  for (let stance of [-1, 0, 1]) {
    const b = document.createElement('button');
    b.textContent = ['守', '平', '攻'][stance + 1];
    b.onclick = () => {
      G.act(test, [-1, stance]);
      draw();
    };
    $('testbar').appendChild(b);
  }
  draw();
}
function tryStep(i) {
  safe(() => {
    let path = G.path(test, i);
    if (!path) throw Error('先处理阻挡');
    for (const j of path.slice(0, -1)) G.act(test, [j, 'pass']);
    info(G.act(test, [i, G.tile(test, i) === 'Z' ? 2 : 0]) || '移动');
    draw();
  });
}
function download(k) {
  const { maps, ...world } = db;
  const a = document.createElement('a');
  a.download = k + '.json';
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(k === 'world' ? world : k === 'map' ? maps[f] : maps, null, 2)]),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function loadFile(id, fn) {
  $(id).onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const t = await file.text();
    safe(() => fn(JSON.parse(t)));
    e.target.value = '';
  };
}
loadFile('input', (obj) => {
  if (obj.rows) {
    checkMap(obj);
    change(() => (db.maps[f] = obj));
  } else if (Array.isArray(obj) && obj.length === 55) {
    obj.forEach(checkMap);
    change(() => (db.maps = obj));
  } else if (obj.foes && obj.npcs && obj.items) change(() => Object.assign(db, obj));
  else throw Error('不支持的配置格式');
});
function validate() {
  safe(() => {
    const a = audit(G);
    out(
      (a.errors.join('\n') || '通过 · ' + a.report.length + ' 层') +
        '\n' +
        JSON.stringify(a.report[f], null, 1),
    );
  });
}
function summary(r) {
  return (
    policies[r.strategy] +
    ' · ' +
    (r.s.ending ? '通关' : '停在 ' + (r.s.f + 1) + ' 层') +
    '　HP ' +
    r.s.hp +
    '　损失 ' +
    r.s.loss +
    '　步 ' +
    r.s.steps +
    ' ' +
    r.reason
  );
}
function runAll() {
  safe(() => out(policies.map((_, i) => summary(solve(G, mode(), i))).join('\n')));
}
function auto() {
  safe(() => {
    rec = campaign(G, mode(), mode() === 2 ? 3 : 2);
    out(summary(rec));
    rewind();
  });
}
loadFile('replay', (r) => {
  if (!Array.isArray(r.trace)) throw Error('需要 replays 下的记录');
  rec = r;
  rewind();
});
function rewind() {
  if (rec) {
    resetView();
    at = 0;
    test = G.start(rec.mode);
    draw();
    info('已就绪 · ' + rec.trace.length + ' 次操作');
  }
}
function advance(n = 1) {
  safe(() => {
    if (!rec) return info('请先加载记录');
    if (!test) rewind();
    while (at < rec.trace.length && n-- > 0) {
      G.act(test, rec.trace[at]);
      at++;
    }
    info(at + ' / ' + rec.trace.length + ' · ' + (test.log[0] || '移动'));
    if (at === rec.trace.length) {
      stop();
      out(JSON.stringify(test) === JSON.stringify(rec.s) ? '终态一致' : '终态不同，请检查修改');
    }
    draw();
  });
}
function play() {
  if (interval) stop();
  else if (rec) {
    if (!test) rewind();
    interval = setInterval(() => advance(), 55);
  }
}
$('floor').onchange = (e) => {
  f = +e.target.value;
  refresh();
};
$('category').onchange = fields;
$('id').onchange = edit;
sheet.onload = async () => {
  await fieldSheet.decode();
  select('category', categories);
  refresh();
  choose('#');
};
