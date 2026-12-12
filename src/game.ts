import { fight, power } from './core.ts';
export const dirs = [1, 11, -1, -11];
export function game(db: any) {
  const { maps, items, foes, shops } = db;
  const zone = (f: number) => (f >= 50 ? f - 50 : Math.floor(f / 10));
  const start = (mode = 1, f = 0) => ({
    mode,
    f,
    pos: maps[f].rows.join('').indexOf('<'),
    seen: [f],
    cleared: {} as Record<string, number>,
    hp: [960, 610, 510][mode],
    a: [16, 14, 14][mode],
    d: [11, 9, 9][mode],
    g: 0,
    y: mode === 0 ? 5 : 2,
    b: 1,
    r: 0,
    k: 0,
    j: 0,
    p: 0,
    tag: 0,
    stance: 0,
    debt: 0,
    charm: 0,
    w: 0,
    t: 0,
    flags: {} as Record<string, number>,
    kills: 0,
    loss: 0,
    steps: 0,
    secs: 0,
    ending: 0,
    echo: 0,
    spent: 0,
    log: [] as string[],
  });
  type S = ReturnType<typeof start> & Record<string, any>;
  function tile(s: S, i: number, f = s.f) {
    if (i < 0 || i >= 121) return '#';
    if (s.cleared[f + ':' + i]) return '.';
    const c = maps[f].rows[Math.floor(i / 11)][i % 11];
    return s.mode === 2 && c === '0' && f % 3 === 2 ? '8' : c;
  }
  function enemy(s: S, c: string) {
    const z = zone(s.f),
      base = foes[z + c];
    if (!base) return null;
    const e = { ...base };
    if (c === 'z') {
      const bells = (s.flags['bell' + (z * 10 + 2)] || 0) + (s.flags['bell' + (z * 10 + 6)] || 0);
      e.a -= bells * 5;
      e.d -= bells * 4;
      e.bells = bells;
    }
    if (c === 'Z') {
      e.a -= s.echo * 2;
      e.d -= s.echo;
      e.hp -= s.echo * 20;
    }
    if (s.mode === 2 && 'uvzZ'.includes(c)) {
      e.hp += 32;
      e.a += 3;
    }
    if (s.mode === 0 && 'zZq'.includes(c)) e.d -= 4;
    return e;
  }
  function path(s: S, to: number) {
    const q = [s.pos],
      prev = { [s.pos]: -1 };
    for (let i of q) {
      if (i === to) {
        const a: number[] = [];
        while (i !== s.pos) {
          a.unshift(i);
          i = prev[i];
        }
        return a;
      }
      for (const d of dirs) {
        const j = i + d;
        if (!(j in prev) && (j === to || '.<>?'.includes(tile(s, j)))) {
          prev[j] = i;
          q.push(j);
        }
      }
    }
    return null;
  }
  function npc(f: number) {
    return { 4: 5, 5: 6, 7: 7, 9: 8 }[f % 10] ?? zone(f);
  }
  function price(s: S, i: number) {
    return shops[i][3] + zone(s.f) * 4;
  }
  function gain(s: S, item: any) {
    let [name, key, v] = item;
    if (key === 'hp')
      v = Math.floor(v * (1 + 0.55 * zone(s.f)) * (s.mode === 0 ? 1.4 : s.mode === 2 ? 0.85 : 1));
    s[key] += v;
    return name + ' +' + v;
  }
  function move(s: S, cmd: any): string {
    const [i, opt] = cmd,
      f = s.f,
      z = zone(f),
      id = f + ':' + i,
      c = tile(s, i),
      e = enemy(s, c);
    const need = (ok: any, msg: string) => {
      if (!ok) throw Error(msg);
    };
    const flag = (k: string) => {
      need(!s.flags[k], '已经完成');
      s.flags[k] = 1;
    };
    if (s.ending) throw Error('旅途已结束');
    if (i === -1) {
      need([0, 1, -1].includes(opt), '无效姿态');
      s.stance = opt;
      return ['守势', '平衡', '强攻'][opt + 1];
    }
    function warp(t: number, mark = '<') {
      need(maps[t], '已到边界');
      const p = maps[t].rows.join('').indexOf(mark);
      need(p >= 0, '缺少落点');
      s.f = t;
      s.pos = p;
      if (!s.seen.includes(t)) s.seen.push(t);
      return '抵达 ' + maps[t].name;
    }
    if (i === -2) {
      need(s.seen.includes(opt), '尚未抵达');
      return warp(opt);
    }
    if (i === -3) {
      const d = opt - s.pos;
      need(
        s.j && dirs.includes(d / 2) && tile(s, opt) === '.' && tile(s, s.pos + d / 2) !== '#',
        '跃靴只能越过相邻非墙格，落在空地',
      );
      s.pos = opt;
      s.j--;
      s.steps++;
      return '跃过一格';
    }
    need(Number.isInteger(i) && (dirs.includes(i - s.pos) || i === s.pos), '距离过远');
    let msg = '',
      stay = false;
    if ('<>?'.includes(c) && opt === 'pass') {
      s.pos = i;
      s.steps++;
      return '';
    }
    if (e) {
      if (c === 'Z') need(s.flags.boss4, '先击败长夜摆渡人');
      const r = fight(s, e);
      need(r.win, r.hit <= 0 ? '无法破防' : '生命不足');
      if (c === 'Z') need([1, 2, 3].includes(opt) && (opt !== 3 || s.echo === 5), '需要五声回响');
      s.hp -= r.loss;
      s.loss += r.loss;
      s.g += r.gold;
      s.kills++;
      msg = e.name + ' −' + r.loss + ' HP  +' + r.gold + ' 金';
      if (c === 'z') {
        flag('boss' + z);
        msg += ' · ' + db.chapters[z];
      }
      if (c === 'q') {
        flag('echo' + z);
        s.echo++;
        msg += ' · ' + db.echoes[z];
      }
      if (c === 'Z') s.ending = opt;
    } else if (items[c]) {
      msg = gain(s, items[c]);
      if ('wt'.includes(c)) s[c]++;
      if (c === 's') flag('tag' + z);
      if (c === '*') {
        flag('cache' + f);
        msg += ' · ' + db.secrets[f === 51 ? 10 : z * 2 + Number(f % 10 === 7)];
      }
    } else if ('YBRK'.includes(c)) {
      const k = c.toLowerCase();
      need(s[k] > 0, '缺少' + items[k][0]);
      s[k]--;
      msg = '消耗 ' + items[k][0];
      if (c === 'K') ((msg += ' · ' + gain(s, items.H) + ' · 金 +18'), (s.g += 18));
    } else if (c === '%') {
      need(s.p, '缺少破壁锤');
      s.p--;
      msg = '击碎裂砖';
    } else if (c === '!') {
      flag('bell' + f);
      msg = '铜钟停摆 · 本区章主攻 −5 防 −4';
    } else if (c === '=') {
      need(s.flags['bell' + (10 * z + 2)], '先拨动第 ' + (10 * z + 3) + ' 层铜钟');
      msg = '潮闸开启';
    } else if (c === '?') {
      if (!s.flags['portal' + z]) {
        need(s.k, '下潜需要一把潮钥');
        s.k--;
        flag('portal' + z);
      }
      return warp(50 + z);
    } else if (c === '>') {
      if (f % 10 === 9) need(s.flags['boss' + z], '先击败本区章主');
      return warp(f + 1);
    } else if (c === '<') {
      if (f === 0) return warp(0);
      return f >= 50 ? warp(z * 10 + 5, '?') : warp(f - 1, '>');
    } else if (c === '$') {
      need(shops[opt], '请选择货物');
      const cost = price(s, opt);
      need(s.g >= cost, '金币不足');
      flag('shop' + f + '_' + opt);
      s.g -= cost;
      s.spent += cost;
      msg = gain(s, shops[opt]) + ' 金 −' + cost;
      stay = true;
    } else if (c === 'n') {
      const t = npc(f);
      if (t === 5) {
        need(s.flags['tag' + z], '先取回本层旧名牌');
        flag('quest' + z);
        s.tag--;
        s.k++;
        s.g += 25;
        msg = db.quests[z] + ' · 潮钥 +1 金 +25';
      } else if (t === 7) {
        flag('debt');
        s.debt = 1;
        msg = '钱商契约生效';
      } else {
        return db.npcs[t][1];
      }
      stay = true;
    } else if (c !== '.') throw Error('无法通行');
    if (!stay) {
      if (c !== '.') s.cleared[id] = 1;
      s.pos = i;
      s.steps++;
    }
    return msg;
  }
  function act(s: S, cmd: any) {
    const msg = move(s, cmd);
    if (msg) {
      s.log.unshift(msg);
      s.log.length = Math.min(32, s.log.length);
    }
    return msg;
  }
  return { db, start, tile, enemy, path, act, zone, npc, price };
}
export function pack(s: any) {
  const raw = JSON.stringify(s);
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = (Math.imul(h, 31) + raw.charCodeAt(i)) | 0;
  return JSON.stringify({ version: 2, h, raw });
}
export function unpack(str: string) {
  const { version, h, raw } = JSON.parse(str);
  const s = JSON.parse(raw);
  if (
    ![1, 2].includes(version) ||
    JSON.parse(pack(s)).h !== h ||
    !Array.isArray(s.seen) ||
    !s.seen.includes(s.f) ||
    !Number.isInteger(s.pos) ||
    s.hp <= 0 ||
    !s.flags ||
    !s.cleared
  )
    throw Error('存档损坏或版本不兼容');
  if (version === 1) s.secs ??= 0;
  const fields =
    'mode f pos hp a d g y b r k j p tag stance debt charm w t kills loss steps secs ending echo spent'.split(
      ' ',
    );
  if (
    fields.some((k) => !Number.isSafeInteger(s[k]) || (k !== 'stance' && s[k] < 0)) ||
    s.pos >= 121 ||
    s.mode > 2 ||
    Math.abs(s.stance) > 1 ||
    s.ending > 3 ||
    !Array.isArray(s.log) ||
    s.log.some((x) => typeof x !== 'string') ||
    s.seen.some((f) => !Number.isInteger(f) || f < 0 || f >= 55)
  )
    throw Error('存档字段不完整');
  return s;
}
