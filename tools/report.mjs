import fs from 'node:fs';
import { game } from '../src/game.ts';
import { data } from './load.mjs';
import { solve, policies } from './solver.ts';
const G = game(data);
const names = JSON.parse(fs.readFileSync('data/classic-names.json'));
const read = (name) => JSON.parse(fs.readFileSync('replays/' + name + '.json'));
const classic = read('1-2'),
  modes = ['休闲', '经典', '挑战'];
let guide = [
  '# 潮钟塔 · 航海指南',
  '',
  '第一次登塔建议从经典或休闲开始。下表和逐层清单使用经典破晓线。若想看完整剧情，优先阅读下潜一节。',
  '',
  '## 起步',
  '',
  '1. 从上方走廊向东贴墙南下，在 (11,8) 取第一把黄钥。原路返回，按 E 转强攻。',
  '2. 向西连过绿、红、绿三只史莱姆。强攻损血 39、33、39，合计 111，平衡姿态合计 140。在 (3,1) 拿第二把黄钥再上楼。首层宝库可留到拿剑后回来。',
  '3. 第二层留意中间的潮钥和东南商人。第三层停钟，第四层优先拿潮刃。第五层拿旧名牌，回到入口附近交还。',
  '4. 每次购物前检查攻防临界。第三章的铸字机群需要足够防御，最后两章多留血瓶与商店疗伤额度。用 F 免费回到之前的店铺。',
  '',
  '## 下潜与分歧',
  '',
  '每章第 2 层可捡一把潮钥，第 5 层完成委托也能获得一把。第 6 层的旋涡首次进入花一把，第 9 层的青色潮箱也花一把。第一次下潜先找珍珠坠。隐主伤害过高时可先返回，等换过武器再来。使用传送可以从任何已到达区域脱身。',
  '',
  '|章|第 3、7 层停钟|潮刃 / 船盾|委托|潮下目的地|',
  '|---|---|---|---|---|',
];
for (let z = 0; z < 5; z++)
  guide.push(
    '|' +
      [
        data.zones[z],
        [3 + 10 * z, 7 + 10 * z].join('、'),
        [4 + 10 * z, 7 + 10 * z].join(' / '),
        data.quests[z],
        data.maps[50 + z].name,
      ].join('|') +
      '|',
  );
guide.push(
  '',
  '第 50 层先击败长夜摆渡人。触碰潮心时选择「守住钟塔」进入守潮人结局，或选「敲碎潮心」进入破晓结局。击败五位隐主后可选「唤醒全城」，进入万家灯火结局。结局面板可以撤销最后一战。',
  '',
  '## 破晓线首领战前参考',
  '',
  '攻防为基础值，姿态单独列示。血量不必完全相同，只需严格大于预览损失。',
  '',
  '|敌人|战前生命|攻 / 防|姿态|损失|',
  '|---|---:|---|---|---:|',
);
const stance = (s) => ['守', '平', '攻'][s.stance + 1];
for (let t of classic.ledger.filter((x) => ['z', 'Z'].includes(x.what)))
  guide.push(
    '|' +
      [
        names[G.zone(t.f - 1) + t.what] || G.db.foes[G.zone(t.f - 1) + t.what].name,
        t.before.hp,
        t.before.a + ' / ' + t.before.d,
        stance(t.before),
        t.before.hp - t.after.hp,
      ].join('|') +
      '|',
  );
guide.push(
  '',
  '## 逐层行动表',
  '',
  '以下使用默认画风的敌人名称。保留关键目标，省去空地移动。坐标按列、行书写，以左上角外墙为 (0,0)。遇到楼梯挡路选择「只经过」。剑盾自动生效。若点击目的地提示被阻挡，先按清单完成前一个目标。完整逐格输入见 [原始记录](replays/1-2.json)，可用制图室播放。',
);
for (let [i, m] of data.maps.slice(0, 50).entries()) {
  const list = classic.ledger.filter((t) => t.f === i + 1);
  const end = list.at(-1).after;
  guide.push(
    '',
    '### ' + (i + 1) + 'F　' + m.name,
    '',
    m.hint + '。离场时生命 ' + end.hp + '，基础攻防 ' + end.a + ' / ' + end.d + '，金币 ' + end.g + '。',
    '',
    list
      .map((t) => {
        if (t.at === -1) return '换' + stance(t.after) + '势';
        if (t.at === -2) return t.msg;
        const foe = data.foes[G.zone(i) + t.what];
        const action = foe
          ? (names[G.zone(i) + t.what] || foe.name) + '〔损 ' + (t.before.hp - t.after.hp) + '〕'
          : t.what === '>'
            ? '上楼'
            : t.msg.split(' · ')[0];
        return action + '(' + (t.at % 13) + ',' + Math.floor(t.at / 13) + ')';
      })
      .join(' → '),
  );
}
fs.writeFileSync('WALKTHROUGH.md', guide.join('\n') + '\n');
let bal = [
  '# 数值与策略回归',
  '',
  '## 样本与边界',
  '',
  '下表从初始状态重跑，每次只使用正式动作。统一选择破晓线，首轮不下潜。停在某层表示这一策略没有找到下一条可行路径，不能据此断言该存档已经无解。',
  '',
  '|难度|策略|结果|生命|基础攻 / 防|损血|金币|步数|',
  '|---|---|---|---:|---|---:|---:|---:|',
];
for (let mode of [0, 1, 2])
  for (let [i, name] of policies.entries()) {
    const { s } = solve(G, mode, i);
    bal.push(
      '|' +
        [
          modes[mode],
          name,
          s.ending ? '通关' : '停在 ' + (s.f + 1) + 'F',
          s.hp,
          s.a + ' / ' + s.d,
          s.loss,
          s.g,
          s.steps,
        ].join('|') +
        '|',
    );
  }
bal.push(
  '',
  '综合路线以当前可达目标的收益减去路径代价排序。攻击与防御策略只在指定一侧购买属性。低损策略增加损血权重并先买治疗，装备策略为剑盾与停钟加权，探索策略更愿意支付探路损失，保守策略提高钥匙开销权重。各策略都尝试三种姿态。目标距离计入每步 0.16，消耗门钥通常计 5，潮箱计 21。',
  '',
  '## 经典模式的获取次序实验',
  '',
  '固定破晓结局和商店策略，调整宝石优先级。',
);
for (const v of [0, 1]) {
  const { s } = solve(G, 1, 0, 2, 50, v);
  bal.push(
    '',
    '- ' +
      (v ? '优先取靛晶' : '优先取两类中代价较低者') +
      '，' +
      s.steps +
      ' 步，损失 ' +
      s.loss +
      '，余血 ' +
      s.hp +
      '，' +
      (s.ending ? '到达破晓' : '停在 ' + (s.f + 1) + ' 层') +
      '。',
  );
}
bal.push(
  '',
  '## 发行记录',
  '',
  '|难度|结局|步数|总损血|剩余 HP|攻 / 防|金|黄 / 蓝 / 赤 / 潮|',
  '|---|---|---:|---:|---:|---|---:|---|',
);
for (let name of fs.readdirSync('replays').filter((n) => n.endsWith('.json'))) {
  const { s } = read(name.slice(0, -5));
  bal.push(
    '|' +
      [
        modes[s.mode],
        '[' + data.endings[s.ending - 1].split(' · ')[0] + '](replays/' + name + ')',
        s.steps,
        s.loss,
        s.hp,
        s.a + ' / ' + s.d,
        s.g,
        [s.y, s.b, s.r, s.k].join(' / '),
      ].join('|') +
      '|',
  );
}
bal.push(
  '',
  '## 调整依据',
  '',
  '地图扩为 13 × 13 后，早期试跑曾在第 23 至 28 层耗尽黄钥。补充岔道钥匙，加入有限的黄钥与蓝钥库存。另一轮经典探索路线剩 24 把黄钥、14 把蓝钥，第二、三章章主无损。调整了后半段部分钥匙和门的颜色与位置，同时提高章主攻击。现有经典破晓记录剩 ' +
    classic.s.y +
    ' 把黄钥、' +
    classic.s.b +
    ' 把蓝钥。以下是这条路线的五次章主损血。',
  '',
  classic.ledger
    .filter((t) => t.what === 'z')
    .map((t) => t.f + 'F ' + t.msg.split(' −')[0] + ' ' + (t.before.hp - t.after.hp))
    .join('，') + '。',
  '',
  '首区强化起价 78 金，每章增加 20 金。其他商品每章加 4 金。小瓶基础回复 20，大瓶 65。每个店铺的每项商品只能买一次。',
  '',
  '经典模式单买攻击在第 21 层停下，单买防御在第 11 层遇阻。优先靛晶与优先探索均有合法通关路线。挑战模式的七种初始策略都在主塔内受阻，加入下潜后，装备优先与探索优先分别通过。挑战的破晓与万家灯火记录共用前序行动，在潮心处分歧。搜索没有证明全局最优。',
);
fs.writeFileSync('BALANCE.md', bal.join('\n') + '\n');
