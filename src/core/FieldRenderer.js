import { MONSTERS, clamp } from './Classes.js';
import { CharacterAnimator } from '../graphics/CharacterAnimator.js';

export class FieldRenderer {
  constructor(canvas, labels, art) {
    Object.assign(this, { canvas, labels, art });
    this.g = canvas.getContext('2d', { alpha: false });
    this.l = labels.getContext('2d');
    this.knightAnimator = new CharacterAnimator();
    this.reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
  }
  resize() {
    const w = Math.max(1, this.canvas.clientWidth),
      h = Math.max(1, this.canvas.clientHeight);
    const scale = clamp(Math.min(w / 585, h / 298), 1.28, 3.5);
    this.canvas.width = Math.min(960, Math.round(w / scale));
    this.canvas.height = Math.min(640, Math.round(h / scale));
    this.labels.width = w;
    this.labels.height = h;
    this.sx = w / this.canvas.width;
    this.sy = h / this.canvas.height;
    this.g.imageSmoothingEnabled = false;
  }
  center(engine) {
    this.cameraX = engine.p.x;
    this.cameraY = engine.p.y;
    this.marker = null;
    this.knightAnimator.previous = null;
    this.knightAnimator.transition = null;
  }
  coordinates(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (clientX - r.left) / this.sx + this.left, y: (clientY - r.top) / this.sy + this.top };
  }
  draw(e) {
    const { g, l, canvas, labels } = this,
      p = e.p,
      map = e.map,
      t = Date.now(),
      w = canvas.width,
      h = canvas.height;
    this.cameraX += (p.x - this.cameraX) * 0.17;
    this.cameraY += (p.y - this.cameraY) * 0.17;
    const knightFrame = e.knight ? this.knightAnimator.sample(p, e.knight, t) : null;
    const camera = this.knightAnimator.camera(knightFrame, this.reducedMotion?.matches);
    this.left = Math.round(clamp(this.cameraX - w * 0.5 + camera.dx, 0, map.width - w));
    this.top = Math.round(clamp(this.cameraY - h * 0.57 + camera.dy, 0, map.height - h));
    const left = this.left,
      top = this.top;
    g.setTransform(1, 0, 0, 1, -left, -top);
    g.drawImage(map.background, left, top, w, h, left, top, w, h);
    map.drawWater(g, t / 1000, left, top, left + w, top + h);
    if (camera.shade) {
      g.fillStyle = 'rgba(23,20,36,' + camera.shade + ')';
      g.fillRect(left, top, w, h);
    }
    l.clearRect(0, 0, labels.width, labels.height);
    const visible = (x, y, pad = 50) =>
      x > left - pad && x < left + w + pad && y > top - 10 && y < top + h + pad;
    const items = map.props.filter((v) =>
      visible(v.x, v.y, Math.max(v.image.height, v.image.width / 2)),
    );
    const actors = [];
    const actor = (body, kind, x, y, id, hero = false) => {
      if (!visible(x, y)) return;
      const mon = Object.hasOwn(MONSTERS, kind),
        walk = body.state === 'walk',
        frame = walk
          ? Math.floor(t / 125) % 4
          : mon && kind === 'slime'
            ? Math.floor(t / 480) % 2
            : 0;
      const sprite =
        hero && knightFrame ? knightFrame.sprite : this.art.actor(kind, body.dir, frame, p.east);
      const entry = { x, y, image: sprite, body, kind, id, hero, mon };
      items.push(entry);
      actors.push(entry);
    };
    for (const m of e.monsters) if (m.hp > 0) actor(m, m.kind, m.x, m.y, m.id);
    for (const r of e.remotes.values()) actor(r, r.job, r.rx, r.ry, r.id);
    if (e.knight) {
      const head = e.knight.head;
      if (head && visible(head.x, head.y)) items.push({ x: head.x, y: head.y, head });
      for (const summon of e.knight.summons || []) {
        if (visible(summon.x, summon.y)) items.push({ x: summon.x, y: summon.y, summon });
      }
      for (const ally of e.knight.allies || []) {
        if (ally.hp > 0) actor(ally, 'knight', ally.x, ally.y, ally.id);
      }
    }
    for (const d of e.drops) if (visible(d.x, d.y)) items.push({ x: d.x, y: d.y, drop: true });
    actor(p, p.job, p.x, p.y, e.sync.id, true);
    items.sort((a, b) => a.y - b.y);
    for (const v of items) {
      const x = Math.round(v.x),
        y = Math.round(v.y);
      if (v.head) {
        this.knightAnimator.drawHead(g, v.head, t);
        continue;
      }
      if (v.summon) {
        this.knightAnimator.drawSummon(g, v.summon, t);
        continue;
      }
      if (v.drop) {
        const bob = Math.round(Math.sin(t / 200));
        g.fillStyle = '#65603c';
        g.fillRect(x - 4, y - 2, 8, 3);
        g.fillStyle = '#94612f';
        g.fillRect(x - 3, y - 8 + bob, 7, 7);
        g.fillStyle = '#e4b148';
        g.fillRect(x - 3, y - 8 + bob, 6, 5);
        g.fillStyle = '#fff0a5';
        g.fillRect(x - 2, y - 8 + bob, 3, 2);
        continue;
      }
      if (v.body) {
        g.fillStyle = '#23342755';
        g.beginPath();
        g.ellipse(x, y - 1, 10, 3, 0, 0, Math.PI * 2);
        g.fill();
        if (v.hero || v.id === e.target) {
          g.strokeStyle = v.hero ? '#fff0ac' : '#ffb09d';
          g.lineWidth = 1;
          g.beginPath();
          g.ellipse(x, y - 1, 13, 4, 0, 0, Math.PI * 2);
          g.stroke();
        }
        if (v.hero && e.hiddenUntil > t) g.globalAlpha = 0.48;
      }
      const attack = v.body?.state === 'attack' ? 1 : 0;
      if (v.hero && knightFrame) this.knightAnimator.draw(g, p, e.knight, t, knightFrame);
      else g.drawImage(v.image, x - Math.floor(v.image.width / 2), y - v.image.height - attack);
      g.globalAlpha = 1;
    }
    if (this.marker && t - this.marker.at < 700) {
      const { x, y } = this.marker;
      g.strokeStyle = '#fff4be';
      g.beginPath();
      g.moveTo(x - 6, y);
      g.lineTo(x, y - 3);
      g.lineTo(x + 6, y);
      g.lineTo(x, y + 3);
      g.closePath();
      g.stroke();
    }
    for (const a of actors) {
      const x = Math.round((a.x - left) * this.sx),
        y = Math.round((a.y - top) * this.sy);
      if (a.mon) {
        const sel = a.id === e.target;
        const text = a.body.name || MONSTERS[a.kind][p.east ? 'east' : 'name'];
        const maxHp = a.body.maxHp || MONSTERS[a.kind].hp;
        const armored = a.body.hpInvulnerable && a.body.maxArmorGauge > 0;
        this.text(text, x, y + 13, sel ? '#ffe0a8' : '#f5eed6', sel ? 13 : 11);
        if (sel || armored || a.body.hp < maxHp) {
          l.fillStyle = '#292d27';
          l.fillRect(x - 18, y + 17, 36, 4);
          l.fillStyle = armored ? '#a9cbdc' : '#db997a';
          const ratio = armored ? a.body.armorGauge / a.body.maxArmorGauge : a.body.hp / maxHp;
          l.fillRect(x - 17, y + 18, 34 * clamp(ratio, 0, 1), 2);
        }
      } else {
        const above = y - (a.hero && knightFrame ? 45 : 33) * this.sy;
        this.text(a.body.name, x, above, a.hero ? '#fff0ab' : '#ccf4e3', 14);
        if (a.hero) {
          l.fillStyle = '#ffe197';
          l.beginPath();
          l.moveTo(x - 3, above + 5);
          l.lineTo(x + 3, above + 5);
          l.lineTo(x, above + 9);
          l.fill();
        }
        const msg = e.bubbles.get(a.id);
        if (msg && msg.until > t) this.speech(msg.text, x, above - 10);
        if (e.knight?.allies?.includes(a.body)) {
          l.fillStyle = '#314639';
          l.fillRect(x - 15, y + 4, 30, 4);
          l.fillStyle = '#9ec591';
          l.fillRect(x - 14, y + 5, 28 * clamp(a.body.hp / a.body.maxHp, 0, 1), 2);
        }
      }
    }
    for (const fx of e.effects) {
      const age = Math.max(0, (t - fx.at) / 850);
      if (age >= 1) continue;
      const x = Math.round(fx.x),
        y = Math.round(fx.y - 10);
      g.fillStyle = fx.color;
      g.strokeStyle = fx.color;
      g.globalAlpha = Math.min(1, (1 - age) * 2);
      if (fx.style === 'area') {
        g.beginPath();
        g.ellipse(x, y, 6 + age * 46, 3 + age * 24, 0, 0, Math.PI * 2);
        g.stroke();
      } else
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4,
            rad = 4 + age * 18;
          g.fillRect(
            Math.round(x + Math.cos(angle) * rad),
            Math.round(y + Math.sin(angle) * rad - age * 4),
            fx.style === 'slash' ? 4 : 2,
            2,
          );
        }
      if (fx.style === 'bolt' && age < 0.45) {
        g.beginPath();
        g.moveTo(x + 8, y - 30);
        g.lineTo(x - 3, y - 15);
        g.lineTo(x + 4, y - 16);
        g.lineTo(x, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      if (fx.text)
        this.text(fx.text, (x - left) * this.sx, (y - top - 13 - age * 15) * this.sy, fx.color, 16);
    }
  }
  text(value, x, y, color, size) {
    const l = this.l;
    l.textAlign = 'center';
    l.font = 'bold ' + size + 'px "Malgun Gothic",sans-serif';
    l.lineJoin = 'round';
    l.strokeStyle = '#263426';
    l.lineWidth = 3;
    l.strokeText(value, x, y);
    l.fillStyle = color;
    l.fillText(value, x, y);
  }
  speech(value, x, y) {
    const l = this.l;
    l.font = '13px "Malgun Gothic",sans-serif';
    const lines = [''];
    for (const c of value) {
      let n = lines.length - 1;
      if (l.measureText(lines[n] + c).width > 165) {
        lines.push('');
        n++;
      }
      lines[n] += c;
    }
    const width = Math.max(...lines.map((s) => l.measureText(s).width)) + 16,
      height = lines.length * 17 + 8;
    x = clamp(x, width / 2 + 3, this.labels.width - width / 2 - 3);
    y = clamp(y, height + 3, this.labels.height - 5);
    l.fillStyle = '#fbf3d9';
    l.strokeStyle = '#504b39';
    l.lineWidth = 1.5;
    l.fillRect(x - width / 2, y - height, width, height);
    l.strokeRect(x - width / 2, y - height, width, height);
    l.beginPath();
    l.moveTo(x - 4, y - 1);
    l.lineTo(x, y + 4);
    l.lineTo(x + 4, y - 1);
    l.fill();
    l.textAlign = 'center';
    l.fillStyle = '#26302b';
    lines.forEach((s, i) => l.fillText(s, x, y - height + 16 + 17 * i));
  }
}
