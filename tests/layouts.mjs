// Verify every entrance against the final maps and the same routing API used for taps.
import { game, WIDTH, CELLS, dirs } from '../src/game.ts';
import { data } from '../tools/load.mjs';
import assert from 'node:assert/strict';
const G = game(data);
let targets = 0;
for (const [f, m] of data.maps.entries()) {
  const s = G.start(1, f);
  const raw = m.rows.join('');
  assert.equal(raw.length, CELLS);
  assert.equal(G.tile(s, s.pos), f === 0 ? '.' : '<');
  assert.equal(raw.split('!').length - 1, Number(f < 50 && [2, 6].includes(f % 10)));
  assert.equal(raw.split('K').length - 1, Number(f < 50 && f % 10 === 8));
  assert.equal(raw.split('*').length - 1, Number(f === 51 || (f < 50 && [1, 7].includes(f % 10))));
  assert.equal(raw.split('?').length - 1, Number(f < 50 && f % 10 === 5));
  if (f < 50 && f % 10 === 3) assert.match(raw, /w/);
  if (f < 50 && f % 10 === 6) assert.match(raw, /t/);
  const before = structuredClone(s);
  for (let i = 0; i < CELLS; i++) {
    if ('.#'.includes(raw[i])) continue;
    const route = G.trail(s, i);
    assert.ok(route, 'No route to ' + (f + 1) + 'F / ' + i);
    let prev = s.pos;
    for (const [step, p] of route.entries()) {
      assert.ok(dirs.includes(p - prev) && raw[p] !== '#');
      if (step < route.length - 1)
        assert.ok('.<>?'.includes(raw[p]) || data.items[raw[p]], 'Intermediate decision ' + raw[p]);
      prev = p;
    }
    if (i !== prev) assert.ok(!'.<>?'.includes(raw[prev]) && !data.items[raw[prev]]);
    targets++;
  }
  assert.deepEqual(s, before);
}
// Take the optional trip to the key, then approach the door. No implicit spending.
const s = G.start();
const door = 9 * WIDTH + 10;
const branch = G.trail(s, door);
assert.equal(branch.at(-1), door);
for (const i of branch.slice(0, -1)) G.act(s, [i, 'pass']);
assert.equal(s.y, 1);
assert.equal(s.hp, 1000);
assert.equal(G.tile(s, door), 'Y');
G.act(s, [door]);
assert.equal(s.y, 0);
assert.equal(G.tile(s, door), '.');
G.act(s, [-2, 0]);
assert.equal(s.pos, G.start().pos);
assert.equal(G.tile(s, door), '.');
assert.deepEqual(G.trail(s, WIDTH + 1), [WIDTH + 6]); // stop at the slime instead of taking damage
console.log('Validated navigation to', targets, 'targets on', data.maps.length, 'layouts');
