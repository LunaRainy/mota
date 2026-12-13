import { fight, power } from '../src/core.ts';
import { dirs } from '../src/game.ts';
export const policies = ['综合', '攻击', '防御', '低损', '装备', '探索', '保守'];
export function solve(G: any, mode = 1, strategy = 0, end = 2, limit = 50, variant = 0) {
  const { start, tile, enemy, act, db, price, zone } = G;
  const dive = end === 3 || variant === 3;
  const s: any = start(mode),
    trace: any[] = [],
    ledger: any[] = [];
  function snapshot() {
    const { hp, a, d, g, y, b, r, k, p, j, w, t, stance, steps, echo } = s;
    return { hp, a, d, g, y, b, r, k, p, j, w, t, stance, steps, echo };
  }
  function run(cmd: any[]) {
    const f = s.f,
      what = cmd[0] < 0 ? '' : tile(s, cmd[0]),
      before = snapshot(),
      msg = act(s, cmd);
    trace.push(cmd);
    if (msg)
      ledger.push({ turn: trace.length, f: f + 1, at: cmd[0], what, msg, before, after: snapshot() });
  }
  function best(e: any) {
    return [0, 1, -1]
      .map((stance) => ({ stance, ...fight({ ...s, stance }, e) }))
      .sort((a, b) => a.loss - b.loss)[0];
  }
  function explore() {
    const dist: any = { [s.pos]: 0 },
      from: any = {},
      q = [s.pos],
      done = new Set(),
      scores: any[] = [];
    const z = zone(s.f),
      sub = s.f >= 50;
    while (q.length) {
      q.sort((a, b) => dist[b] - dist[a]);
      const i = q.pop()!;
      if (done.has(i)) continue;
      done.add(i);
      const c = tile(s, i),
        e = enemy(s, c);
      let value = 0,
        opt: any = undefined;
      if (i !== s.pos || '<>?'.includes(c)) {
        if (
          (c === '>' && (s.f % 10 !== 9 || s.flags['boss' + z])) ||
          c === 'Z' ||
          c === 'z' ||
          (c === 'q' && dive)
        )
          value = 1;
        if (c === 'a' || c === 'd')
          value =
            100 +
            ((strategy === 1 && c === 'a') || (strategy === 2 && c === 'd') ? 120 : 0) +
            (variant === 1 && c === 'd' ? 130 : 0);
        if (c === 'w' || c === 't' || c === '!') value = strategy === 4 ? 410 : 235;
        if (c === 'h' || c === 'H' || c === 'K') value = (c === 'h' ? 31 : 96) * (1 + z * 0.55);
        if (c === 'c' || c === 's' || c === '*') value = c === 's' ? 90 : 45;
        if ('ybrkpj'.includes(c)) value = s[c] > 1 ? 8 : 35;
        if (c === '?' && dive && !s.flags['echo' + z] && (s.k || s.flags['portal' + z]))
          value = s.seen.includes(49) ? 5000 : 300;
        if (c === 'n' && s.f % 10 === 4 && s.flags['tag' + z] && !s.flags['quest' + z]) value = 140;
        if (c === '$') {
          const order =
            strategy === 1
              ? [0, 2]
              : strategy === 2
                ? [1, 2]
                : strategy === 3
                  ? [2, 0, 1]
                  : s.a - s.d >= (variant >= 2 ? 9 : 8)
                    ? [1, 0, 2]
                    : [0, 1, 2];
          if (s.y < 3) order.push(7);
          if (!s.b) order.push(8);
          opt = order.find(
            (v) =>
              s.g >= price(s, v) &&
              !s.flags['shop' + s.f + '_' + v] &&
              (v !== 2 || s.hp < 450 || s.f >= 47),
          );
          if (opt !== undefined) value = 200;
        }
        if (e && best(e).loss === 0 && !value) value = 15;
        if (sub && c === '<' && s.flags['echo' + z]) value = 1;
        const mandatory = c === 'z' || c === 'Z' || c === '>' || c === '<' || c === 'q';
        const weight = [1, 1, 1, 2.2, 1, 0.48, 1.35][strategy];
        const score = mandatory ? value - 10000 - dist[i] : value - dist[i] * weight;
        if (value && (mandatory || score > 0)) scores.push({ i, score, opt });
        if (i !== s.pos && '$nZ'.includes(c)) continue;
      }
      for (const d of dirs) {
        const j = i + d,
          t = tile(s, j),
          foe = enemy(s, t);
        if (
          done.has(j) ||
          t === '#' ||
          (t === '=' && !s.flags['bell' + (10 * z + 2)]) ||
          (t === '%' && !s.p) ||
          ('YBRK'.includes(t) && !s[t.toLowerCase()]) ||
          (t === 'Z' && !s.flags.boss4)
        )
          continue;
        let cost = 0.16;
        if (foe) {
          const r = best(foe);
          if (!r.win) continue;
          cost += r.loss;
        }
        if ('YBRK%'.includes(t)) cost += strategy === 6 ? 48 : t === 'K' ? 21 : 5;
        const total = dist[i] + cost;
        if (total < (dist[j] ?? Infinity)) {
          dist[j] = total;
          from[j] = i;
          q.push(j);
        }
      }
    }
    const pick = scores.sort((a, b) => b.score - a.score)[0];
    if (!pick) return false;
    const path = pick.i === s.pos ? [s.pos] : [];
    for (let j = pick.i; j !== s.pos; j = from[j]) path.unshift(j);
    for (let i of path) {
      const t = tile(s, i),
        e = enemy(s, t);
      if (e) {
        const r = best(e);
        if (r.stance !== s.stance) run([-1, r.stance]);
      }
      run(
        '<>?'.includes(t) && i !== pick.i
          ? [i, 'pass']
          : t === 'Z'
            ? [i, end]
            : pick.opt !== undefined && i === pick.i
              ? [i, pick.opt]
              : [i],
      );
      if (t !== '.') break;
    }
    return true;
  }
  let reason = '';
  try {
    for (let n = 0; n < 4000 && !s.ending && (s.f >= 50 || s.f < limit); n++) {
      if (dive && s.f === 49 && s.flags.boss4 && s.echo < 5) {
        const missing = [0, 1, 2, 3, 4].find((i) => !s.flags['echo' + i])!;
        run([-2, 5 + 10 * missing]);
        continue;
      }
      if (dive && s.seen.includes(49) && s.f % 10 === 5 && s.f < 50 && s.flags['echo' + zone(s.f)]) {
        run([-2, 49]);
        continue;
      }
      if (!explore()) {
        reason = '无可行目标';
        break;
      }
    }
  } catch (err: any) {
    reason = err.message;
  }
  return { mode, strategy, variant, end, reason, trace, ledger, s };
}
// Keep release records reproducible and allow the editor to try other plans after edits.
export function campaign(G: any, mode: number, end: number) {
  const plans =
    mode === 2
      ? [
          [end === 1 ? 4 : 5, 3],
          [4, 3],
          [5, 3],
        ]
      : end === 1
        ? [[0, 1]]
        : end === 3
          ? [[0, 2]]
          : [[0, 0]];
  let best;
  for (const [strategy, variant] of [...plans, [5, 0], [0, 1], [4, 0], [5, 3], [0, 3]]) {
    const r = solve(G, mode, strategy, end, 50, variant);
    if (r.s.ending) return r;
    if (!best || r.s.seen.length > best.s.seen.length) best = r;
  }
  return best!;
}
export function replay(G: any, rec: any) {
  const s = G.start(rec.mode);
  for (let cmd of rec.trace) G.act(s, cmd);
  return s;
}
