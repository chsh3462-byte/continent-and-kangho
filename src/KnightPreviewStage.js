import { CharacterAnimator } from './graphics/CharacterAnimator.js';
import { box, oval } from './graphics/PixelGenerator.js';
import { pixelScale } from './graphics/pixelKnightSprites.js';

// A fixed camera keeps weapon arcs and the detached head visible while allowing
// the combat controller to continue using the actual field coordinates.
const WIDTH = 234,
  HEIGHT = 109;
const anchor = { x: 86, y: 83 };
const opponent = { x: 155, y: 83 };

function arena() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext('2d');
  const box = (color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  box('#29373d', 0, 0, WIDTH, HEIGHT);
  const stones = ['#38454b', '#3c484f', '#3c4b50', '#414d51', '#37444b'];
  for (let row = 0; row < 7; row++) {
    for (let col = -1; col < 12; col++) {
      const x = col * 23 + (row % 2) * 12,
        y = row * 5;
      box(stones[Math.abs((col * 7 + row * 3) % stones.length)], x, y, 22, 4);
      box('#495555', x + 1, y, 19, 1);
    }
  }
  // Recessed lancet windows, paired columns and the academy's bronze pennants.
  for (const center of [12, 64, 117, 170, 222]) {
    for (let y = 2; y < 30; y++) {
      const w = Math.min(8, Math.floor((y - 2) * 0.86) + 1);
      box('#242f35', center - w - 2, y, 2 * w + 5, 1);
      box('#547070', center - w, y, 2 * w + 1, 1);
      if (y > 11) box('#425e62', center + 1, y, w, 1);
    }
    box('#334348', center, 4, 1, 25);
    box('#334348', center - 8, 16, 17, 1);
    box('#919585', center - 11, 30, 23, 2);
    box('#585f5e', center - 12, 32, 25, 2);
  }
  for (const x of [32, 194]) {
    box('#292e32', x - 3, 1, 13, 1);
    box('#b69c64', x - 3, 0, 13, 1);
    box('#674944', x - 1, 1, 9, 19);
    box('#965b4e', x, 1, 6, 17);
    box('#ad785b', x, 1, 1, 17);
    box('#be9b68', x + 2, 4, 2, 9);
    box('#cfa778', x, 7, 6, 2);
    box('#7c5146', x - 1, 20, 3, 2);
    box('#674944', x + 5, 20, 3, 2);
  }
  box('#29373a', 0, 35, WIDTH, 7);
  box('#7c8173', 0, 36, WIDTH, 2);
  box('#515e59', 0, 39, WIDTH, 2);
  for (const x of [0, 47, 179, 230]) {
    box('#27373a', x, 0, 6, 38);
    box('#66716a', x, 0, 2, 36);
    box('#434e4d', x + 2, 0, 2, 36);
    box('#798070', x - 2, 31, 9, 2);
    box('#535f57', x - 3, 33, 11, 5);
    box('#8b8d7b', x - 4, 38, 13, 2);
  }
  // Longer tiles toward the foreground suggest perspective without resampling the sprites.
  let row = 0;
  for (let y = 42; y < HEIGHT; row++) {
    const h = 3 + Math.floor(row * 0.62),
      w = 16 + row * 2;
    const shades = ['#576261', '#5e6763', '#606963', '#596360', '#616b63'];
    for (let c = -1; c < WIDTH / w + 1; c++) {
      const x = c * w + (row % 2) * Math.floor(w / 2);
      box('#485551', x, y, w, h);
      box(shades[Math.abs((c * 2 + row * 3) % 5)], x + 1, y + 1, w - 2, h - 1);
      box('#6c756a', x + 2, y + 1, w - 4, 1);
    }
    y += h;
  }
  const ellipse = (cx, cy, rx, ry, color) => {
    g.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(1 - (y / ry) ** 2));
      g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
  };
  ellipse(117, 80, 90, 19, '#404e50');
  ellipse(117, 78, 90, 19, '#968d70');
  ellipse(117, 77, 87, 17, '#59645d');
  ellipse(117, 77, 81, 15, '#b1a37b');
  ellipse(117, 77, 79, 14, '#68746a');
  ellipse(117, 77, 42, 8, '#79806c');
  ellipse(117, 77, 40, 7, '#68746a');
  const line = (x, y, tx, ty, c) => {
    const n = Math.max(Math.abs(tx - x), Math.abs(ty - y));
    for (let i = 0; i <= n; i++)
      box(c, Math.round(x + ((tx - x) * i) / n), Math.round(y + ((ty - y) * i) / n), 1, 1);
  };
  for (const [x, y] of [
    [117, 64],
    [141, 77],
    [117, 90],
    [93, 77],
  ]) {
    line(117, 77, x, y, '#aaa07c');
  }
  for (const [x, y] of [
    [76, 69],
    [97, 65],
    [137, 65],
    [157, 69],
    [76, 85],
    [157, 85],
    [117, 91],
  ]) {
    box('#c4b17e', x, y, 2, 1);
  }
  return canvas;
}

const DUMMY = [
  '    ccccc    ',
  '   csssssc   ',
  '   csdsdsc   ',
  '   csssssc   ',
  '    ccccc    ',
  '     www     ',
  ' wwbbbbbbbww ',
  'ww bbbbbbb ww',
  'ww bbcccbb ww',
  '   bbcfcbb   ',
  '   bbcccbb   ',
  '    bbbbb    ',
  '     www     ',
  '     wdw     ',
  '     wdw     ',
  '     wdw     ',
  '   wwwwdww   ',
];
const FIEND = [
  ' c       c ',
  ' ct     tc ',
  '  stcccts  ',
  '  ccssscc  ',
  '  cffcffc  ',
  '   cdddc   ',
  '  sccsccs  ',
  'sccscccsccs',
  'sd csssc ds',
  'sd scfcs ds',
  ' c scscs c ',
  '   cdddc   ',
  '   ccdcc   ',
  '  csc csc  ',
  '  dsc csd  ',
  ' ccc   ccc ',
];
const LICH = [
  '    tct    ',
  '   cctcc   ',
  '   ctftc   ',
  '    ccc    ',
  '   csssc   ',
  '   sdfds f ',
  '   csdsc c ',
  '   cccsc c ',
  '  dctccs c ',
  ' dctftccdc ',
  'dccccctcdc ',
  'dccctccc c ',
  '  cctccc c ',
  '  ccsccc c ',
  ' ccssscc c ',
  ' acc ccacc ',
];
const DRAGON = [
  ' c       cc   ',
  ' cs    ccsc  c',
  ' css  ctsc  sc',
  '  cssctfc cssc',
  '  csccscccssc ',
  '   cttcssscs  ',
  '   cffcssccc  ',
  ' cccssccssc  c',
  ' ctsccsssc  sc',
  '  cccstcts csc',
  '    cssssccsc ',
  '    csccsccc  ',
  '   cscc csc   ',
  '  ccsc  cscc  ',
];
const GOLEM = [
  '    ccccc    ',
  '   csssssc   ',
  '   csfffsc   ',
  ' cccccdcccc  ',
  'csssctttcsssc',
  'csscctftccssc',
  'cddcssssscddc',
  'cstcssssscstc',
  'cstcdsssdcscc',
  'ccc cdddc ccc',
  '   csscssc   ',
  '   csc csc   ',
  '  cdsc csdc  ',
  '  cccc cccc  ',
];
const targetLooks = {
  normal: [DUMMY, ['#493e37', '#6d5945', '#d5ae6e', '#a48251', '#d3ab79', '#596e7e']],
  demon: [FIEND, ['#392f34', '#713f45', '#c47961', '#e3ab6d', '#ffe39c', '#93554a']],
  lich: [LICH, ['#323540', '#514a61', '#a19c90', '#727797', '#83d1c1', '#564a65']],
  archlich: [LICH, ['#382d43', '#594667', '#c9b8ae', '#b492ca', '#d0edb5', '#755477']],
  vampire: [FIEND, ['#2f303b', '#4e3644', '#ad8687', '#c2a58b', '#ff8f8f', '#7d4f69']],
  dragon: [DRAGON, ['#313b3c', '#485c4f', '#8ca475', '#bf9963', '#ffdf87', '#697c59']],
  boss: [GOLEM, ['#343d40', '#525f61', '#8f9790', '#ac9665', '#ffd987', '#556873']],
};
function targetArt() {
  return Object.fromEntries(
    Object.entries(targetLooks).map(([key, [rows, palette]]) => {
      const c = document.createElement('canvas'),
        scale = key === 'boss' ? 3 : 2;
      c.width = Math.max(...rows.map((r) => r.length)) * scale;
      c.height = rows.length * scale;
      const g = c.getContext('2d');
      const colors = {
        c: palette[0],
        d: palette[1],
        s: palette[2],
        t: palette[3],
        f: palette[4],
        b: palette[5],
        w: '#8e7355',
        a: '#756b78',
      };
      rows.forEach((row, y) =>
        Array.from(row).forEach((v, x) => {
          if (colors[v]) {
            g.fillStyle = colors[v];
            g.fillRect(x * scale, y * scale, scale, scale);
          }
        }),
      );
      return [key, c];
    }),
  );
}

export class KnightPreviewStage {
  constructor(canvas) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.ctx = canvas.getContext('2d');
    this.background = arena();
    this.dummies = targetArt();
    this.animator = new CharacterAnimator();
    this.canvas = canvas;
    this.direction = 6;
    this.visibleLayers = {};
    this.selectedPart = 'body';
    this.hitTargets = {};
  }
  setScale(value) {
    const scale = pixelScale(value);
    this.canvas.style.width = WIDTH * scale + 'px';
    this.canvas.style.height = HEIGHT * scale + 'px';
    this.canvas.style.maxHeight = 'none';
    this.canvas.style.aspectRatio = 'auto';
    this.scale = scale;
    return scale;
  }
  pick(x, y) {
    for (const part of ['head', 'body']) {
      const p = this.hitTargets[part];
      if (
        p &&
        Math.abs(x - p.x) < (part === 'head' ? 12 : 18) &&
        y < p.y + 5 &&
        y > p.y - (part === 'head' ? 35 : 45)
      )
        return part;
    }
    return null;
  }
  draw(runtime, player, target, now) {
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    g.drawImage(this.background, 0, 0);
    if (!runtime || !player) return;
    const type = target?.type || 'normal';
    const dummy = this.dummies[type] || this.dummies.normal;
    const airborne = ['lich', 'archlich', 'dragon'].includes(type);
    const bob = airborne ? Math.round(Math.sin(now / 320) * 2) - 2 : 0;
    const targetAt = { ...opponent };
    const vital = (target?.hp ?? 0) + (target?.armorGauge ?? 0);
    if (target !== this.lastTarget) this.hitAt = 0;
    else if (vital < this.lastVital) {
      this.hitAt = now;
      this.damage = Math.round(this.lastVital - vital);
    }
    this.lastTarget = target;
    this.lastVital = vital;
    if (now - this.hitAt < 160) targetAt.x += 2;
    if (target) {
      g.fillStyle = '#3b464299';
      g.beginPath();
      g.ellipse(opponent.x, opponent.y, 13, 3, 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = target.hp > 0 ? 1 : 0.28;
      g.drawImage(dummy, targetAt.x - Math.floor(dummy.width / 2), targetAt.y - dummy.height + bob);
      g.globalAlpha = 1;
    }
    const offset = (p) => ({
      ...p,
      x: Math.round(anchor.x + Math.max(-36, Math.min(44, p.x - player.x))),
      y: Math.round(anchor.y + Math.max(-17, Math.min(13, p.y - player.y))),
    });
    const head = runtime.head && offset(runtime.head);
    const summons = (runtime.summons || []).map(offset);
    const view = {
      rank: runtime.rank,
      phase: runtime.phase,
      tempStatLevel: runtime.tempStatLevel,
      dragonRoute: runtime.dragonRoute,
      buffs: runtime.buffs,
      head,
      summons,
      noCooldown: runtime.noCooldown,
      visibleLayers: this.visibleLayers,
      visual: runtime.visual && { ...runtime.visual, target: targetAt },
    };
    const actor = {
      ...player,
      ...anchor,
      dir: this.direction,
      hp: runtime.hp ?? player.hp,
      maxHp: runtime.stats.maxHp,
    };
    g.save();
    oval(g, '#22323799', anchor.x, anchor.y, 13, 4);
    oval(g, '#17292e99', anchor.x, anchor.y, 7, 2);
    if (head && head.y <= actor.y) this.animator.drawHead(g, head, now);
    for (const s of summons) if (s.y <= actor.y) this.animator.drawSummon(g, s, now);
    this.lastFrame = this.animator.draw(g, actor, view, now);
    if (head && head.y > actor.y) this.animator.drawHead(g, head, now);
    for (const s of summons) if (s.y > actor.y) this.animator.drawSummon(g, s, now);
    this.hitTargets = { body: anchor, ...(head ? { head } : {}) };
    if (head) {
      for (const [part, p] of Object.entries(this.hitTargets)) {
        const selected = part === this.selectedPart;
        const color = part === 'head' ? '#ffb7a1' : '#8ebdc2';
        for (const side of [-1, 1]) {
          box(g, color, p.x + side * 11 - (side > 0 ? 3 : 0), p.y + 3, 4, 1);
          box(g, color, p.x + side * 11, p.y, 1, 4);
        }
        if (selected) box(g, '#fff0bb', p.x - 2, p.y + 5, 5, 1);
        g.font = 'bold 7px monospace';
        g.textAlign = 'center';
        g.fillStyle = color;
        g.fillText(part === 'head' ? 'H' : 'B', p.x, p.y + 13);
      }
    }
    const since = now - this.hitAt;
    if (target && since >= 0 && since < 850 && this.damage > 0) {
      g.globalAlpha = Math.min(1, (850 - since) / 220);
      g.font = 'bold 9px monospace';
      g.textAlign = 'center';
      g.lineWidth = 2;
      const y = opponent.y - dummy.height - 5 - Math.round(since / 160);
      const label = String(-this.damage);
      g.strokeStyle = '#2d3030';
      g.strokeText(label, opponent.x, y);
      g.fillStyle = target.hpInvulnerable ? '#edd398' : '#fae3bd';
      g.fillText(label, opponent.x, y);
    }
    g.restore();
  }
}
