import assert from 'node:assert/strict';
import { data } from '../tools/load.mjs';
import { game } from '../src/game.ts';
import { fight } from '../src/core.ts';
const G = game(data);
// Isolated fixtures for negative cases. Never used by the route search.
function beside(f, c) {
  const s = G.start(1, f),
    i = data.maps[f].rows.join('').indexOf(c);
  assert.ok(i >= 0);
  s.pos = i - 1;
  return { s, i };
}
{
  const { s, i } = beside(0, '1');
  const p = fight(s, G.enemy(s, '1'));
  s.hp = p.loss;
  const before = structuredClone(s);
  assert.throws(() => G.act(s, [i]), /生命/);
  assert.deepEqual(s, before);
  s.hp++;
  G.act(s, [i]);
  assert.equal(s.hp, 1);
  assert.equal(G.tile(s, i), '.');
}
{
  const { s, i } = beside(1, '$');
  s.g = 500;
  G.act(s, [i, 0]);
  assert.equal(s.g, 422);
  assert.equal(s.a, 13);
  G.act(s, [i, 7]);
  assert.equal(s.y, 2);
  assert.throws(() => G.act(s, [i, 7]), /完成/);
  assert.throws(() => G.act(s, [i, 0]), /完成/);
}
{
  const { s, i } = beside(0, 'Y');
  s.y = 0;
  assert.throws(() => G.act(s, [i]), /缺少/);
  s.y = 1;
  G.act(s, [i]);
  assert.equal(s.y, 0);
}
{
  const { s, i } = beside(3, '=');
  assert.throws(() => G.act(s, [i]), /铜钟/);
  s.flags.bell2 = 1;
  G.act(s, [i]);
  assert.equal(s.pos, i);
}
{
  const { s, i } = beside(3, '%');
  s.p = 1;
  G.act(s, [i]);
  assert.equal(s.p, 0);
}
{
  const { s, i } = beside(7, 'n');
  G.act(s, [i]);
  assert.equal(s.debt, 1);
  const foe = G.enemy(s, '0');
  assert.equal(fight(s, foe).gold, Math.floor(foe.g * 1.5));
  assert.throws(() => G.act(s, [i]));
}
{
  const { s, i } = beside(49, 'Z');
  assert.throws(() => G.act(s, [i, 2]), /摆渡人/);
}
{
  let s = G.start();
  s.j = 1;
  s.pos = 21;
  G.act(s, [-3, s.pos + 2]);
  assert.equal(s.j, 0);
  assert.equal(s.pos, 23);
}
console.log('Event, tool and resource tests passed');
