import './math.mjs';
import './mechanics.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { data } from '../tools/load.mjs';
import { game, pack, unpack } from '../src/game.ts';
import { fight, critical, abilities, power } from '../src/core.ts';
import { audit, cycles } from '../tools/audit.ts';
const G = game(data),
  a = audit(G);
assert.equal(cycles({ A: ['B'], B: ['A'] }).length, 1);
assert.deepEqual(a.errors, []);
assert.equal(a.report.length, 55);
fs.writeFileSync('tests/audit.json', JSON.stringify(a, null, 1));
const atlas = JSON.parse(fs.readFileSync('assets/atlas.json'));
for (let [k, e] of Object.entries(data.foes)) {
  assert.ok(atlas['e' + k] && abilities[e.skill]);
  for (let diff = -1; diff <= 60; diff++) {
    const hero = { ...G.start(), a: e.d + diff, d: e.a - 5 };
    const r = fight(hero, e),
      c = critical(hero, e);
    if (c.atk < Infinity) {
      assert.ok(fight({ ...hero, a: c.atk }, e).turns < r.turns);
      assert.equal(fight({ ...hero, a: c.atk - 1 }, e).turns, r.turns);
    }
  }
}
let s = G.start();
assert.deepEqual(s, unpack(pack(s)));
assert.throws(() => unpack(pack(s).replace('610', '611')));
const early = JSON.parse(pack(s));
early.version = 1;
assert.deepEqual(unpack(JSON.stringify(early)), s);
assert.throws(() => G.act(s, [-2, 49]));
assert.throws(() => G.act(s, [12]));
assert.equal(G.path(s, 16), null);
assert.deepEqual(G.path(s, 82), [93, 82]);
let counts = 0,
  ends = new Set(),
  modes = new Set(),
  fights = 0;
for (let file of fs.readdirSync('replays').filter((n) => n.endsWith('.json'))) {
  let rec = JSON.parse(fs.readFileSync('replays/' + file));
  s = G.start(rec.mode);
  for (let cmd of rec.trace) {
    const c = G.tile(s, cmd[0]),
      e = G.enemy(s, c),
      old = s.hp,
      g = s.g;
    const pred = e && fight(s, e);
    G.act(s, cmd);
    if (e) {
      assert.ok(pred.win);
      assert.equal(old - s.hp, pred.loss);
      assert.equal(s.g - g, pred.gold);
      assert.equal(G.tile(s, cmd[0]), '.');
      fights++;
    }
    for (let key of ['hp', 'g', 'y', 'b', 'k', 'r', 'p', 'j']) assert.ok(s[key] >= 0);
    counts++;
  }
  assert.deepEqual(s, rec.s);
  assert.ok(s.ending && s.flags.boss4 && s.seen.length >= 50);
  ends.add(s.ending);
  modes.add(s.mode);
}
assert.equal(modes.size, 3);
assert.equal(ends.size, 3);
console.log(
  'Verified',
  counts,
  'legal actions,',
  fights,
  'fights.',
  a.report.reduce((n, v) => n + v.items, 0),
  'items accessible structurally',
);
