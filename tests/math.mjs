import assert from 'node:assert/strict';
import { fight, critical } from '../src/core.ts';
const s = { hp: 20, a: 15, d: 10, debt: 0, stance: 0, charm: 0 };
for (let hp = 1; hp <= 120; hp++)
  for (let d = 0; d < 17; d++) {
    const e = { hp, d, a: 15, skill: 'plain', g: 4 };
    const x = fight(s, e);
    let r = hp,
      l = 0;
    if (d >= 15) l = Infinity;
    else while ((r -= 15 - d) > 0) l += 5;
    assert.equal(x.loss, l);
    assert.equal(x.win, l < 20);
    let i = 15;
    if (x.turns > 1) {
      while (fight({ ...s, a: ++i }, e).turns >= x.turns) {}
      assert.equal(critical(s, e).atk, i);
    }
  }
console.log('2040 combat and threshold checks passed');
