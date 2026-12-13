import { dirs, WIDTH, CELLS } from '../src/game.ts';
export function cycles(graph: Record<string, string[]>) {
  const stack = new Set<string>(),
    done = new Set<string>(),
    loops: string[] = [];
  function visit(k: string) {
    if (stack.has(k)) {
      loops.push([...stack, k].join(' → '));
      return;
    }
    if (done.has(k)) return;
    stack.add(k);
    for (const d of graph[k] || []) visit(d);
    stack.delete(k);
    done.add(k);
  }
  Object.keys(graph).forEach(visit);
  return loops;
}
export function audit(G: any) {
  const { maps, foes, items } = G.db,
    errors: string[] = [],
    report: any[] = [],
    graph: any = {},
    found = new Set();
  const stock: any = { y: 0, b: 1, r: 1, k: 0, p: 0 },
    cost: any = { y: 0, b: 0, r: 0, k: 0, p: 0 };
  const shapes = new Set(),
    valid = '#.<>%n$!?=YBRK';
  for (const [f, m] of maps.entries()) {
    const z = G.zone(f),
      a = m.rows.join(''),
      prefix = f + 1 + 'F ';
    const err = (msg: string) => errors.push(prefix + msg);
    if (m.rows.length !== WIDTH || m.rows.some((r: string) => r.length !== WIDTH)) {
      err('尺寸错误');
      continue;
    }
    if (m.spawn && (!Array.isArray(m.spawn) || m.rows[m.spawn[1]]?.[m.spawn[0]] !== '.'))
      err('起点需要放在空地');
    const count = (k: string) => a.split(k).length - 1;
    if (count('<') !== 1 || count('>') !== Number(f < 49)) err('出入口数量');
    if (
      (f < 50 && f % 10 === 9 && count('z') !== 1) ||
      (f === 49 && count('Z') !== 1) ||
      (f >= 50 && count('q') !== 1)
    )
      err('缺少首领');
    if (
      f < 50 &&
      (((f % 10 === 2 || f % 10 === 6) && !count('!')) ||
        (f % 10 === 5 && !count('?')) ||
        (f % 10 === 4 && (!count('s') || !count('n'))))
    )
      err('缺少关键事件');
    const shape = a.replace(/[^#]/g, '.');
    if (shapes.has(shape)) err('重复布局');
    shapes.add(shape);
    const ids = Array.from({ length: CELLS }, (_, i) => i);
    for (const i of ids) {
      const c = a[i];
      if ((i < WIDTH || i >= CELLS - WIDTH || [0, WIDTH - 1].includes(i % WIDTH)) && c !== '#')
        err('边界缺口 ' + i);
      if (foes[z + c]) found.add(z + c);
      else if (!items[c] && !valid.includes(c)) err('未知符号 ' + c);
    }
    if (!a.includes('<')) continue;
    function flood(blocked: number[] = []) {
      const q = new Set<number>([G.start(1, f).pos]);
      for (const j of q)
        for (const d of dirs) {
          const t = j + d;
          if (t < 0 || t >= CELLS || blocked.includes(t) || '#n$'.includes(a[t])) continue;
          q.add(t);
        }
      return q;
    }
    const all = flood();
    const reaches = (q: Set<number>, i: number) =>
      q.has(i) || ('$n'.includes(a[i]) && dirs.some((d) => q.has(i + d)));
    for (const i of ids) if (a[i] !== '#' && !reaches(all, i)) err('隔离格 ' + i + ' ' + a[i]);
    const targets = ids.filter((i) => '>zZ'.includes(a[i]) || (f >= 50 && a[i] === 'q'));
    const required = (i: number) => {
      const q = flood([i]);
      return targets.some((t) => !q.has(t));
    };
    const enemies = ids.filter((i) => foes[z + a[i]]),
      forced = enemies.filter(required);
    for (const key of Object.keys(stock)) {
      stock[key] += count(key);
      cost[key] += ids.filter(
        (i) => a[i] === (key === 'p' ? '%' : key.toUpperCase()) && required(i),
      ).length;
      if (cost[key] > stock[key]) err('必经门超过累计地面钥匙 ' + key);
    }
    const floor = 'F' + (f + 1);
    graph[floor] = f === 0 ? [] : [f < 50 ? 'exit' + f : 'portal' + z];
    const gated = ids.filter((i) => a[i] === '='),
      open = flood(gated);
    const requirements = (idx: number) => [floor, ...(!open.has(idx) ? ['bell' + z] : [])];
    if (f % 10 === 2 && f < 50) graph['bell' + z] = requirements(a.indexOf('!'));
    if (f % 10 === 5 && f < 50) graph['portal' + z] = requirements(a.indexOf('?'));
    if (f < 50 && f % 10 === 9) graph['boss' + z] = requirements(a.indexOf('z'));
    if (f < 50)
      graph['exit' + (f + 1)] = [
        ...requirements(a.indexOf(f === 49 ? 'Z' : '>')),
        ...(f % 10 === 9 ? ['boss' + z] : []),
      ];
    report.push({
      floor: f + 1,
      reachable: all.size,
      items: ids.filter((i) => items[a[i]] && all.has(i)).length,
      forced,
      optional: enemies.filter((i) => !forced.includes(i)),
      keys: { ...stock },
      doors: { ...cost },
    });
  }
  for (const k of Object.keys(foes)) if (!found.has(k)) errors.push('未放置 ' + k);
  for (const [k, arr] of Object.entries(graph))
    for (const d of arr as string[]) if (!(d in graph)) errors.push(k + ' 缺少前置 ' + d);
  const loops = cycles(graph);
  return { errors: errors.concat(loops), report, graph, loops };
}
