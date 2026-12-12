import { data } from './load.mjs';
import { game } from '../src/game.ts';
import { policies, solve, replay } from './solver.ts';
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
      if (s.ending && (strategy === 0 || v === 3)) {
        assert.deepEqual(replay(G, r), s);
        fs.writeFileSync('replays/' + mode + '-' + end + '.json', JSON.stringify(r));
      }
    }
}
