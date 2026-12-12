export type Hero = { hp: number; a: number; d: number; stance: number; debt: number; charm: number };
export type Foe = {
  name: string;
  hp: number;
  a: number;
  d: number;
  g: number;
  skill: string;
  rank: string;
  zone: number;
};
export function power(s: Hero) {
  return { a: s.a + 3 * s.stance, d: Math.max(0, s.d - 3 * s.stance - 3 * s.debt) };
}
export const abilities = {
  plain: '普通 · 我方先手',
  first: '抢拍 · 额外攻击一次',
  magic: '雾蚀 · 攻击无视防御',
  double: '双刃 · 每次反击两刀',
  spike: '刺壳 · 每次出手自损 6',
  tax: '买路 · 固定损失 45',
  iron: '铁肤 · 每击最多造成 14',
  bell: '逆钟 · 先攻并追加 30',
  wave: '叠浪 · 每两次反击再追击一次',
  gear: '棘轮 · 每击最多造成 28，反击两刀',
  mirror: '倒影 · 每次出手自损 17，敌人先攻',
  night: '无灯 · 每轮反击附加 22',
  end: '涨潮 · 先攻，敌人第 i 次攻击追加 4i',
  deep: '溺名 · 每轮反击两刀，额外损失 60',
};
export function fight(s: Hero, e: Foe) {
  const { a, d } = power(s),
    k = e.skill;
  const hit = Math.min(a - e.d, k === 'iron' ? 14 : k === 'gear' ? 28 : Infinity);
  const turns = hit <= 0 ? Infinity : Math.ceil(e.hp / hit);
  const n = turns - 1 + +['first', 'bell', 'mirror', 'end'].includes(k);
  const blows =
    n * (['double', 'gear', 'deep'].includes(k) ? 2 : 1) + (k === 'wave' ? Math.floor(n / 2) : 0);
  const per = Math.max(0, e.a - (k === 'magic' ? 0 : d));
  const extra =
    {
      tax: 45,
      spike: turns * 6,
      bell: 30,
      mirror: turns * 17,
      night: n * 22,
      end: n * (n + 1) * 2,
      deep: 60,
    }[k] || 0;
  const loss = hit <= 0 ? Infinity : blows * per + Math.max(0, extra - 20 * s.charm);
  return { hit, turns, blows, loss, per, win: loss < s.hp, gold: Math.floor(e.g * (1 + 0.5 * s.debt)) };
}
export function critical(s: Hero, e: Foe) {
  const f = fight(s, e),
    next = fight({ ...s, a: s.a + 1 }, e);
  let atk = e.d + 1;
  if (f.turns === 1 || f.hit === (e.skill === 'iron' ? 14 : e.skill === 'gear' ? 28 : Infinity))
    atk = Infinity;
  else if (f.hit > 0) {
    const threshold = Math.ceil(e.hp / (f.turns - 1));
    atk =
      threshold > (e.skill === 'iron' ? 14 : e.skill === 'gear' ? 28 : Infinity)
        ? Infinity
        : e.d + threshold;
  }
  return {
    atk,
    def: e.skill === 'magic' ? Infinity : e.a,
    save: f.loss === Infinity ? null : f.loss - next.loss,
  };
}
