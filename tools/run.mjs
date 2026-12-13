import { data } from './load.mjs';
import { game } from '../src/game.ts';
import { policies, solve, campaign, replay } from './solver.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const G = game(data);
if (process.argv[2] === 'verify') {
  for (const name of fs.readdirSync('replays').filter((n) => n.endsWith('.json'))) {
    const r = JSON.parse(fs.readFileSync('replays/' + name));
    const s = replay(G, r);
    assert.deepEqual(s, r.s);
    assert.equal(s.ending, r.end);
    console.log(name, 'OK', s.steps, s.hp);
  }
} else {
  const limit = Number(process.argv[2]) || 50;
  for (const mode of [1, 0, 2])
    for (const [strategy, v, end] of [
      ...policies.map((_, i) => [i, 0, 2]),
      [0, 1, 1],
      [0, 2, 3],
      ...(mode === 2
        ? [
            [4, 3, 1],
            [5, 3, 2],
          ]
        : []),
    ]) {
      const r = solve(G, mode, strategy, end, limit, v),
        s = r.s;
      console.log(
        [
          mode,
          policies[strategy],
          end,
          s.f + 1,
          s.hp,
          s.a,
          s.d,
          s.g,
          s.loss,
          s.steps,
          s.echo,
          s.ending,
          r.reason,
        ].join(' '),
      );
    }
  if (limit === 50) {
    const records = new Map();
    for (const mode of [0, 1, 2])
      for (const end of [1, 2, 3]) {
        const r = campaign(G, mode, end);
        assert.equal(r.s.ending, end, 'Missing route for mode ' + mode + ' ending ' + end);
        assert.deepEqual(replay(G, r), r.s);
        records.set(mode + '-' + end, JSON.stringify(r));
        console.log('Route', mode, end, policies[r.strategy], r.s.steps, 'steps', r.s.hp, 'HP');
      }
    for (const [name, raw] of records) fs.writeFileSync('replays/' + name + '.json', raw);
  }
}
