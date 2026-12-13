const sheet = new Image(),
  icons = {};
const $ = (id) => document.getElementById(id);
const harbor = new Image(),
  pose = new Image();
let classic = true,
  stone = true;
const fieldSheet = new Image();
fieldSheet.src = stoneURL;

harbor.src = harborURL;
pose.src = poseURL;
sheet.src = atlasURL;
const labels = new Map(Object.entries(vintageNames).map(([key, name]) => [db.foes[key].name, name]));
function skinText(text) {
  if (!classic) return text;
  const split = text.indexOf(' −');
  const name = split < 0 ? text : text.slice(0, split);
  return labels.has(name) ? labels.get(name) + text.slice(name.length) : text;
}
function setStyle(value) {
  stone = value === 'stone';
  classic = stone || value === true;
  document.body.classList.toggle('stone', stone);
  document.body.classList.toggle('classic', classic);
  for (const key of Object.keys(icons)) delete icons[key];
}
function sprite(ctx, k, x, y, size = 64, h = size, alternate = false) {
  if (stone) {
    const name = /^floor\d/.test(k) ? 'paving' : k.startsWith('wall') ? 'brick' + k[4] : k;
    const [sx, sy] = (alternate && mosaic[name + '~']) || mosaic[name];
    ctx.drawImage(fieldSheet, sx, sy, 40, 40, x, y, size, h);
    return;
  }
  const [sx, sy] = coords[k];
  const layer = classic ? (alternate && pose.naturalWidth ? pose : sheet) : harbor;
  ctx.drawImage(layer, sx, sy, 32, 32, x, y, size, h);
}
function icon(k, css = 'icon') {
  if (!icons[k]) {
    let cvs = document.createElement('canvas');
    cvs.width = cvs.height = stone ? 40 : 32;
    sprite(cvs.getContext('2d'), k, 0, 0, cvs.width);
    icons[k] = cvs.toDataURL();
  }
  return '<img alt="" class="' + css + '" src="' + icons[k] + '">';
}
function paint(canvas, G, s, time = 0, show = true, hero = 0, walk = 0, hover = -1, flash = null) {
  const g = canvas.getContext('2d'),
    z = G.zone(s.f),
    tick = Math.floor(time / 440),
    size = 64;
  const res = stone ? 40 : 64;
  if (canvas.width !== WIDTH * res) canvas.width = canvas.height = WIDTH * res;
  g.setTransform(res / 64, 0, 0, res / 64, 0, 0);
  g.imageSmoothingEnabled = false;
  for (let i = 0; i < CELLS; i++) {
    let x = (i % WIDTH) * size,
      y = Math.floor(i / WIDTH) * size,
      t = G.tile(s, i),
      e = G.enemy(s, t),
      n = (i * 17 + s.f * 7 + Math.floor(i / WIDTH) * 3) % 8;
    if (t === '#' || t === '%') {
      const rim = i < WIDTH || i >= CELLS - WIDTH || i % WIDTH === 0 || i % WIDTH === WIDTH - 1;
      sprite(g, stone && rim ? 'rim' : 'wall' + z + (t === '%' ? 7 : n % 7), x, y);
      if (!classic && [26, 38, 117, 129].includes(i)) {
        g.fillStyle = '#201726';
        g.fillRect(x + 25, y + 33, 14, 19);
        sprite(g, 'fire', x + 6, y - 3 + (tick % 2) * 3, 52);
      }
      if (t === '%') {
        if (stone) {
          g.strokeStyle = '#3b2427';
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(x + 38, y);
          g.lineTo(x + 24, y + 20);
          g.lineTo(x + 40, y + 30);
          g.lineTo(x + 17, y + 54);
          g.lineTo(x + 23, y + 64);
          g.stroke();
        }
        g.fillStyle = '#efbd82';
        g.fillRect(x + 29, y + 8, 5, 9);
      }
      continue;
    }
    sprite(g, 'floor' + z + n, x, y);
    if (!classic && G.tile(s, i - WIDTH) === '#') {
      g.fillStyle = '#070b1d66';
      g.fillRect(x, y, 64, 9);
    }
    if ((!stone && z === 1) || t === '?') {
      g.fillStyle = '#59d7c775';
      for (let a = 0; a < 3; a++)
        g.fillRect(x + ((i * 37 + a * 17 + tick * 4) % 48), y + 12 + a * 18, 11, 2);
    }
    if (t !== '.') {
      const k = e ? 'e' + z + t : t === 'n' ? 'n' + G.npc(s.f) : t === '$' ? (stone ? 'vendor' : '*') : t;
      const bob = e || t === 'n' || t === '?' ? 2 * ((tick + i) % 2) : 0;
      if (stone && (e || t === 'n' || t === '$')) {
        g.fillStyle = '#12102166';
        g.beginPath();
        g.ellipse(x + 32, y + 54, 23, 6, 0, 0, Math.PI * 2);
        g.fill();
      } else if (e || t === 'n') {
        g.fillStyle = '#0c1020a8';
        g.fillRect(x + 11, y + 48, 42, 8);
      }
      if (t === '?') {
        g.save();
        g.translate(x + 32, y + 32);
        g.rotate((tick * Math.PI) / 2);
        sprite(g, k, -32, -32);
        g.restore();
      } else if (classic && e) {
        const extent = show && !stone ? 56 : 64;
        sprite(g, k, x + (64 - extent) / 2, y - bob, extent, extent, !!bob);
      } else sprite(g, k, x, y - bob - (e && show ? 5 : 0), 64, 64 + bob);
      if (t === '$' && !stone) {
        sprite(g, 'g', x + 24, y - 5, 40);
      }
      if (e && show) {
        let r = fight(s, e);
        g.font = stone ? 'bold 22px Arial,sans-serif' : 'bold 18px Consolas,monospace';
        g.textAlign = stone ? 'left' : 'center';
        g.lineWidth = 5;
        const txt = r.hit <= 0 ? (stone ? '???' : '×') : String(r.loss);
        g.strokeStyle = '#0a0d1a';
        g.fillStyle = r.loss === 0 ? '#8affc2' : r.win ? '#ffe3a4' : '#ff887a';
        if (stone) {
          g.strokeStyle = '#0009';
          g.lineJoin = 'round';
          g.fillStyle = !r.win ? '#ff2020' : !r.loss ? '#a2ffa0' : '#fff';
        }
        g.strokeText(txt, x + (stone ? 1 : 32), y + (stone ? 62 : 60), 58);
        g.fillText(txt, x + (stone ? 1 : 32), y + (stone ? 62 : 60), 58);
      }
    }
    if (hover === i) {
      g.strokeStyle = '#ffe0a1';
      g.lineWidth = 3;
      g.strokeRect(x + 2, y + 2, 60, 60);
    }
  }
  if (hero >= 0) {
    const x = (s.pos % WIDTH) * 64,
      y = Math.floor(s.pos / WIDTH) * 64;
    if (stone) {
      sprite(g, 'floor' + z + '0', x, y);
    } else {
      g.fillStyle = '#f1be5533';
      g.fillRect(x, y, 64, 64);
      g.strokeStyle = '#f6c682';
      g.lineWidth = 2;
      g.strokeRect(x + 2, y + 2, 60, 60);
    }
    sprite(g, 'hero' + hero + walk, x, y - (classic ? 0 : 4));
  }
  if (flash && time < flash.until) {
    const x = (flash.i % WIDTH) * 64,
      y = Math.floor(flash.i / WIDTH) * 64,
      q = (flash.until - time) / flash.duration;
    g.save();
    g.globalAlpha = q;
    if (flash.hit) {
      g.strokeStyle = '#ffcf91';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x + 3, y + 59);
      g.lineTo(x + 60, y + 5);
      g.stroke();
      if (flash.loss) {
        g.strokeStyle = '#ff644c';
        g.strokeRect(0, 0, WIDTH * 64, WIDTH * 64);
      }
    } else {
      if (flash.door) {
        g.globalAlpha = q;
        sprite(g, flash.door, x, y - 55 * (1 - q));
      }
      for (let u = 0; u < 10; u++) {
        g.fillStyle = u % 2 ? '#ffe891' : '#88ffda';
        g.fillRect(
          x + 30 + Math.cos(u * 2.5) * (60 - q * 45),
          y + 30 + Math.sin(u * 2.5) * (60 - q * 45),
          5,
          5,
        );
      }
    }
    g.restore();
  }
}
