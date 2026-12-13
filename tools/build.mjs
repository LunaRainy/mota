import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { data } from './load.mjs';
const read = (p) => fs.readFileSync(p, 'utf8');
const url = (p) => 'data:image/png;base64,' + fs.readFileSync('assets/' + p + '.png').toString('base64');
const css = read('src/style.css').replace('SKY', url('harbor'));
const head =
  'const vintageNames=' +
  read('data/classic-names.json') +
  ',db=' +
  JSON.stringify(data) +
  ',coords=' +
  read('assets/stone.json') +
  ',stoneURL="' +
  url('stone') +
  '", stoneMotionURL="' +
  url('stone-motion') +
  '", atlasURL="' +
  url('classic') +
  '", poseURL="' +
  url('classic-motion') +
  '", harborURL="' +
  url('atlas') +
  '",score=' +
  read('assets/music.json') +
  ';';
const compile = (p) =>
  stripTypeScriptTypes(read(p))
    .replace(/^import .*$/gm, '')
    .replace(/^export /gm, '');
const common = [compile('src/core.ts'), compile('src/game.ts'), read('src/render.js')].join('\n');
function build(src, code, name) {
  const html = read(src)
    .replace('/*STYLE*/', () =>
      name === 'index'
        ? css +
          '\n' +
          read('src/stone.css').replace('UPLANDS', url('uplands')).replace('PAVING', url('paving'))
        : css,
    )
    .replace('/*CODE*/', () => [head, common, code].join('\n').replaceAll('</script', '<\\/script'));
  fs.writeFileSync('dist/' + name + '.html', html.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, ''));
}
build(
  'src/shell.html',
  read('src/stone.js') + '\n' + read('src/sound.js') + '\n' + read('src/ui.js'),
  'index',
);
if (fs.existsSync('tools/editor.html'))
  build(
    'tools/editor.html',
    compile('tools/solver.ts') + '\n' + compile('tools/audit.ts') + '\n' + read('tools/editor.js'),
    'editor',
  );
