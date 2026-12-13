/* Compact, icon-based status area. Indicators share the same values as the other skins. */
const portraitHUD = matchMedia('(max-aspect-ratio: 6/5)');
portraitHUD.addEventListener('change', () => {
  if (started && stone) update();
});
function stoneHud(m, a, d) {
  const units = [
    ['floor', '楼层', s.f < 50 ? s.f + 1 : '潮下 ' + (s.f - 49)],
    ['star', '切换姿态', G.zone(s.f) + 1 + (s.stance === 0 ? '' : s.stance > 0 ? ' 攻' : ' 守')],
    ['hp', '生命', s.hp],
    ['sword', '攻击', a],
    ['shield', '防御', d],
    ['g', '金币', s.g],
    ['scroll', '击杀', s.kills],
  ];
  const stats = units
    .map(([key, label, value]) => {
      const content = icon(key) + '<strong>' + value + '</strong>';
      if (key === 'star')
        return (
          '<button class="indicator stance" title="第' +
          (G.zone(s.f) + 1) +
          '章 · ' +
          stances[s.stance + 1] +
          ' · 切换姿态 (E)" onclick="stanceMenu()" aria-label="切换姿态">' +
          content +
          '</button>'
        );
      if (key === 'floor')
        return (
          '<button class="indicator location" title="' +
          esc(m.name + ' · ' + m.hint) +
          '" onclick="logs()" aria-label="楼层详情">' +
          content +
          '</button>'
        );
      return (
        '<div class="indicator" title="' +
        label +
        '" aria-label="' +
        label +
        ' ' +
        value +
        '">' +
        content +
        '</div>'
      );
    })
    .join('');
  const keys = [...(s.k ? 'ybrk' : 'ybr')]
    .map((k, i) => {
      const label = ['黄钥', '蓝钥', '赤钥', '潮钥'][i];
      return (
        '<span title="' +
        label +
        '" aria-label="' +
        label +
        s[k] +
        '">' +
        String(s[k]).padStart(2, '0') +
        '</span>'
      );
    })
    .join('');
  $('left').innerHTML = stats + '<div class="keyring">' + keys + '</div>';
  const tools = [
    ['book', '图鉴', 'book()', 'M'],
    ['fly', '传送', 'travel()', 'F'],
    ['bag', '背包', 'bag()', 'B'],
    ['save', '存档', 'slots()', 'Q 快存'],
    ['load', '读档', 'slots(true)', 'L 快读'],
    ['gear', '设置', 'settings()', 'Esc'],
    ...(portraitHUD.matches
      ? [
          ['undo', '撤销', 'undo()', 'Z'],
          ['log', '日志', 'logs()', ''],
          ['help', '说明', 'help()', ''],
        ]
      : []),
  ];
  $('right').innerHTML =
    '<nav aria-label="工具">' +
    tools
      .map(
        ([key, text, action, keybind]) =>
          '<button aria-label="' +
          text +
          '" title="' +
          text +
          (keybind ? ' (' + keybind + ')' : '') +
          '" onclick="' +
          action +
          '">' +
          icon(key) +
          '<span>' +
          text +
          '</span></button>',
      )
      .join('') +
    '</nav><div class="rank">' +
    modes[s.mode] +
    '<span>' +
    m.name +
    '</span></div>';
  $('foot').innerHTML = '<span id="detail"></span>';
}
