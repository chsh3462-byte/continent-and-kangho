// Shared native-pixel drawing primitives are also used by the knight animator.
export { art as pixelCanvas, box, poly, oval, line, diamond, sparkle };
// All measurements are native art pixels. Scanline silhouettes stay crisp at any zoom.
const ink = '#23352e';
const metal = ['#384855', '#617683', '#a3b3ad', '#e0dcca', '#fff1cd'];
const gold = ['#645032', '#ac7939', '#e0b757', '#ffe49c'];
const skin = ['#714b44', '#b67a5b', '#dfa47b', '#ffce98', '#ffe4b7'];
const wood = ['#3f3b2f', '#654b33', '#89633f', '#b58752', '#d9ae67'];
const jobs = {
  knight: {
    cloth: ['#26374e', '#365679', '#4c82a0', '#8fbec5'],
    hair: ['#60422e', '#a77a48', '#d9ae6e'],
    head: 'helm',
    weapon: 'sword',
  },
  rogue: {
    cloth: ['#343047', '#504462', '#7e6484', '#baa0ad'],
    hair: ['#352d36', '#604552', '#846573'],
    head: 'hood',
    weapon: 'knife',
  },
  mage: {
    cloth: ['#403653', '#69507c', '#916e9a', '#c6a3c3'],
    hair: ['#71513e', '#a18560', '#d9bd83'],
    head: 'hat',
    weapon: 'staff',
  },
  priest: {
    cloth: ['#655642', '#aa986d', '#d1c49a', '#f9edc5'],
    hair: ['#594132', '#976143', '#c99664'],
    head: 'mitre',
    weapon: 'wand',
  },
  swordsman: {
    cloth: ['#373e48', '#566679', '#8098a1', '#bdd0c5'],
    hair: ['#292e36', '#404451', '#656577'],
    head: 'knot',
    weapon: 'saber',
  },
  shadow: {
    cloth: ['#38313c', '#643f4a', '#8f5763', '#bb8790'],
    hair: ['#272c34', '#464353', '#6f6473'],
    head: 'wrap',
    weapon: 'knife',
  },
  taoist: {
    cloth: ['#374544', '#59746d', '#87a18c', '#c2c9a4'],
    hair: ['#323439', '#4b5052', '#707779'],
    head: 'crown',
    weapon: 'talisman',
  },
  healer: {
    cloth: ['#4e4b52', '#827079', '#b39498', '#e1c5b5'],
    hair: ['#302e34', '#574147', '#886166'],
    head: 'pin',
    weapon: 'fan',
  },
};
function seeded(seed) {
  let value = seed >>> 0 || 1;
  return () => (value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function art(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  paint(ctx);
  return canvas;
}
function box(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function poly(c, color, points) {
  const ys = points.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
    const xs = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[j],
        b = points[i],
        cy = y + 0.5;
      if (a[1] > cy !== b[1] > cy) xs.push(a[0] + ((cy - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const start = Math.ceil(xs[i] - 0.5),
        end = Math.ceil(xs[i + 1] - 0.5);
      if (end > start) box(c, color, start, y, end - start, 1);
    }
  }
}
function oval(c, color, x, y, rx, ry) {
  for (let row = Math.floor(y - ry); row <= y + ry; row++) {
    const width = rx * Math.sqrt(Math.max(0, 1 - ((row - y) / ry) ** 2));
    if (width > 0.5)
      box(c, color, Math.ceil(x - width), row, Math.floor(x + width) - Math.ceil(x - width) + 1, 1);
  }
}
function line(c, col, x1, y1, x2, y2, width = 1) {
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= n; i++)
    box(c, col, x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, width, width);
}
function shadow(c, x, y, rx, ry) {
  oval(c, 'rgba(24,41,35,.26)', x, y, rx, ry);
}
function diamond(c, col, x, y, r) {
  poly(c, col, [
    [x, y - r],
    [x + r + 1, y],
    [x, y + r + 1],
    [x - r, y + 1],
  ]);
}
function sparkle(c, x, y, col) {
  box(c, col, x - 1, y, 3, 1);
  box(c, col, x, y - 1, 1, 3);
}
function grass(c, east, index) {
  const random = seeded(index * 137 + 405),
    base = east ? '#708955' : '#7f995d';
  box(c, base, 0, 0, 24, 24);
  const palette = east
    ? ['#68844e', '#78945b', '#869e60', '#526f45']
    : ['#769156', '#879f64', '#98ad70', '#5e7c4d'];
  for (let i = 0; i < 28; i++) {
    const x = Math.floor(random() * 24),
      y = Math.floor(random() * 24);
    box(c, palette[i % 3], x, y, random() * 2 + 1, 1);
    if (i % 9 === 0) {
      box(c, palette[3], x, y, 3, 1);
      box(c, palette[1], x + 1, y - 2, 1, 2);
      box(c, palette[2], x + 3, y - 1, 1, 1);
    }
  }
}
function leafLobe(c, x, y, rx, ry, palette, random) {
  oval(c, palette[0], x, y + 1, rx, ry);
  oval(c, palette[1], x, y - 1, rx - 1, ry - 1);
  oval(c, palette[2], x - 1, y - 3, rx - 2, Math.max(2, ry - 3));
  for (let i = 0; i < rx * 1.6; i++) {
    const dx = (random() * 2 - 1) * (rx - 2),
      dy = (random() * 2 - 1) * (ry - 2);
    if ((dx / rx) ** 2 + (dy / ry) ** 2 > 0.73) continue;
    const px = x + dx,
      py = y + dy;
    const col = dy / ry + (dx / rx) * 0.3 < 0.15 ? palette[3] : palette[1];
    box(c, col, px, py, random() * 3 + 1, 1);
    if (i % 3 === 0) box(c, col, px + 1, py - 1, 2, 1);
  }
}
function oak(c, variant) {
  const r = seeded(variant * 97 + 350),
    tall = variant % 3;
  const p =
    variant % 3 === 2
      ? ['#2d493c', '#3d6043', '#547747', '#75934c']
      : ['#294a39', '#386044', '#517947', '#76994e'];
  shadow(c, 35, 79, 27, 4);
  poly(c, wood[0], [
    [28, 38],
    [36, 35],
    [41, 57],
    [40, 72],
    [47, 79],
    [36, 78],
    [30, 81],
    [29, 76],
    [22, 80],
    [28, 70],
  ]);
  poly(c, wood[2], [
    [30, 41],
    [35, 40],
    [38, 62],
    [36, 73],
    [39, 76],
    [33, 74],
    [28, 77],
    [31, 67],
  ]);
  line(c, wood[3], 31, 51, 32, 66, 2);
  line(c, wood[1], 36, 64, 33, 74);
  poly(c, wood[1], [
    [31, 61],
    [18, 51],
    [13, 39],
    [19, 40],
    [22, 48],
    [34, 54],
  ]);
  poly(c, wood[2], [
    [36, 52],
    [48, 40],
    [51, 29],
    [55, 27],
    [53, 43],
    [39, 60],
  ]);
  const lobes = [
    [14, 43, 12, 11],
    [49, 44, 15, 11],
    [31, 48, 16, 12],
    [13, 30, 12, 12],
    [54, 31, 12, 12],
    [35, 33, 20, 16],
    [23, 18, 14, 12],
    [43, 18, 15, 13],
    [32, 13, 14, 11],
    [19, 33, 13, 10],
    [42, 36, 13, 10],
  ];
  for (const [x, y, rx, ry] of lobes) leafLobe(c, x + r() * 3 - 1, y + tall + r() * 2, rx, ry, p, r);
  for (let i = 0; i < 19; i++) {
    const x = 7 + r() * 51,
      y = 11 + r() * 30;
    if (((x - 34) / 29) ** 2 + ((y - 28) / 21) ** 2 < 0.82) {
      box(c, '#94ab61', x, y, 3, 1);
      box(c, '#829c52', x + 2, y - 1, 2, 1);
    }
  }
}
function bamboo(c, variant) {
  const r = seeded(variant * 57 + 191);
  shadow(c, 27, 84, 22, 3);
  const stalks = [
    [11, 16, 6],
    [21, 4, 23],
    [30, 14, 36],
    [40, 8, 46],
    [47, 31, 48],
  ];
  for (const [base, top, tip] of stalks) {
    line(c, '#36513e', tip, top, base, 82, 3);
    line(c, '#79915b', tip + 1, top, base + 1, 81);
    for (let y = top + 8; y < 81; y += 10) {
      const x = tip + ((base - tip) * (y - top)) / (82 - top);
      box(c, '#b0b279', x - 1, y, 5, 1);
      box(c, '#456447', x - 1, y + 1, 5, 1);
      const sign = r() < 0.5 ? -1 : 1,
        l = 5 + r() * 5;
      line(c, '#445d40', x, y, x + sign * l, y - 8);
      for (let j = 0; j < 4; j++) {
        const q = x + (sign * (j + 1) * l) / 4,
          h = y - (j + 1) * 2;
        poly(c, j % 2 ? '#7f995d' : '#55794e', [
          [q, h],
          [q + sign * 4, h - 5],
          [q + sign * 8, h - 6],
          [q + sign * 4, h - 2],
        ]);
        poly(c, '#3b6849', [
          [q, h],
          [q - sign * 3, h - 3],
          [q - sign * 5, h - 7],
          [q - sign * 4, h - 2],
        ]);
      }
    }
  }
}
const stone = ['#414b4a', '#626e6c', '#87928a', '#a7ad99', '#c7c4a6'];
function masonry(c, x, y, w, h, seed) {
  const r = seeded(seed);
  box(c, stone[1], x, y, w, h);
  for (let row = 0; row < h; row += 5) {
    for (let xx = -(row % 10 ? 4 : 0); xx < w; xx += 9) {
      const left = Math.max(0, xx),
        width = Math.min(w, xx + 8) - left;
      if (width <= 0) continue;
      const bh = Math.min(4, h - row);
      box(c, stone[2 + Math.floor(r() * 2)], x + left, y + row, width, bh);
      box(c, stone[4], x + left + 1, y + row, Math.max(0, width - 2), 1);
    }
  }
}
function roof(c, x, y, w, h, east, variant) {
  const pal = east
    ? ['#263f43', '#3a5559', '#58706b', '#829383', '#b1af8e']
    : variant % 2
      ? ['#443e3b', '#704d42', '#955f48', '#b88259', '#d19d68']
      : ['#303d48', '#4c6069', '#637b7e', '#899891', '#bdc1a5'];
  const points = east
    ? [
        [x - 3, y + h - 5],
        [x + 7, y + h - 6],
        [x + w * 0.28, y + 2],
        [x + w * 0.72, y + 2],
        [x + w - 7, y + h - 6],
        [x + w + 3, y + h - 5],
        [x + w, y + h],
        [x, y + h],
      ]
    : [
        [x, y + h - 2],
        [x + w * 0.23, y],
        [x + w * 0.78, y],
        [x + w, y + h - 2],
        [x + w, y + h + 2],
        [x, y + h + 2],
      ];
  poly(c, pal[0], points);
  for (let j = 2; j < h - 2; j += 4) {
    const inset = Math.round((1 - j / h) * w * (east ? 0.29 : 0.23));
    box(c, pal[2], x + inset, y + j, w - 2 * inset, 3);
    box(c, pal[1], x + inset, y + j + 3, w - 2 * inset, 1);
    for (let i = inset + (j % 8 ? 1 : 4); i < w - inset - 2; i += 7) {
      box(c, pal[3], x + i, y + j, 4, 1);
      box(c, pal[1], x + i, y + j + 1, 1, 2);
    }
  }
  box(c, pal[4], x + w * 0.25, y, w * 0.5, 1);
  box(c, pal[3], x + 1, y + h - 3, w - 2, 1);
  if (east)
    for (const side of [0, 1]) {
      const px = x + (side ? w : 0),
        d = side ? 1 : -1;
      line(c, pal[0], px, y + h - 3, px + 3 * d, y + h - 9, 2);
      box(c, pal[4], px + 3 * d, y + h - 9, 2, 2);
    }
}
function windowPane(c, x, y, w, h) {
  box(c, wood[0], x, y, w, h);
  box(c, '#627468', x + 1, y + 1, w - 2, h - 2);
  box(c, '#b6aa78', x + 2, y + 2, w - 4, 2);
  box(c, wood[1], x + Math.floor(w / 2), y, 1, h);
  box(c, wood[1], x, y + Math.floor(h / 2), w, 1);
}
function house(c, east, variant) {
  shadow(c, 45, 75, 43, 3);
  box(c, wood[0], 10, 29, 72, 42);
  box(c, east ? '#b4aa87' : '#b7ac87', 12, 31, 68, 37);
  box(c, '#d3c6a1', 13, 44, 63, 19);
  box(c, '#928b70', 72, 33, 8, 35);
  for (const x of [12, 35, 55, 77]) {
    box(c, wood[1], x, 30, 3, 38);
    box(c, wood[3], x, 35, 1, 31);
  }
  box(c, wood[1], 11, 39, 69, 4);
  box(c, wood[3], 11, 40, 69, 1);
  if (!east) {
    line(c, wood[2], 15, 43, 30, 62, 2);
    line(c, wood[2], 56, 63, 76, 43, 2);
    box(c, stone[1], 62, 6, 9, 21);
    masonry(c, 63, 7, 7, 18, 29);
  }
  windowPane(c, 18, 46, 12, 13);
  windowPane(c, 61, 46, 12, 13);
  box(c, wood[0], 38, 44, 15, 25);
  box(c, wood[2], 40, 46, 11, 21);
  for (let i = 42; i < 51; i += 3) box(c, wood[1], i, 46, 1, 21);
  box(c, gold[2], 48, 56, 2, 2);
  roof(c, 4, 10, 84, 29, east, variant);
  masonry(c, 8, 68, 75, 4, 20);
  box(c, stone[2], 35, 72, 21, 3);
  box(c, stone[3], 33, 75, 25, 2);
  if (east)
    for (const x of [17, 71]) {
      box(c, wood[0], x, 40, 1, 5);
      oval(c, '#8f483b', x, 47, 3, 4);
      box(c, '#e99659', x - 1, 44, 2, 6);
      box(c, gold[3], x, 51, 1, 3);
    }
}
function banner(c, x, y, length, col) {
  box(c, wood[1], x - 2, y - 1, 15, 2);
  poly(c, '#424341', [
    [x, y],
    [x + 11, y],
    [x + 11, y + length - 4],
    [x + 6, y + length],
    [x, y + length - 3],
  ]);
  poly(c, col, [
    [x + 1, y],
    [x + 10, y],
    [x + 10, y + length - 5],
    [x + 6, y + length - 2],
    [x + 1, y + length - 4],
  ]);
  box(c, gold[2], x + 2, y + 1, 7, 1);
  diamond(c, gold[2], x + 5, y + 9, 3);
  box(c, gold[3], x + 5, y + 5, 1, 10);
}
function gate(c, east, variant) {
  shadow(c, 71, 105, 69, 5);
  if (east) {
    for (const x of [13, 111]) {
      masonry(c, x, 86, 20, 16, 9 + x);
      box(c, wood[0], x + 2, 42, 16, 44);
      box(c, '#9d4e37', x + 4, 43, 11, 43);
      box(c, '#c4794c', x + 4, 43, 2, 43);
    }
    box(c, wood[0], 12, 39, 120, 14);
    for (const x of [24, 44, 91, 111])
      poly(c, wood[2], [
        [x, 51],
        [x + 9, 51],
        [x + 2, 62],
        [x - 2, 64],
      ]);
    box(c, '#96563c', 14, 39, 116, 9);
    box(c, gold[1], 13, 43, 118, 2);
    roof(c, 4, 6, 136, 32, true, variant);
    box(c, wood[0], 54, 37, 36, 16);
    box(c, gold[2], 55, 38, 34, 14);
    box(c, '#394b46', 57, 40, 30, 10);
    for (const x of [62, 70, 78]) {
      box(c, gold[2], x, 42, 5, 1);
      box(c, gold[2], x + 2, 41, 1, 7);
      box(c, gold[2], x, 46, 5, 1);
    }
    for (const x of [36, 104]) {
      line(c, wood[0], x, 46, x, 60);
      oval(c, '#874735', x, 64, 6, 6);
      box(c, '#cd6d44', x - 3, 59, 5, 10);
      box(c, gold[2], x - 4, 58, 8, 1);
      box(c, gold[2], x - 3, 70, 6, 1);
      box(c, '#aa5741', x, 71, 1, 4);
    }
    return;
  }
  masonry(c, 4, 51, 136, 48, 382);
  // Hollow arch, with its voussoirs traced at native resolution.
  const arch = [
    [53, 102],
    [53, 80],
    [55, 72],
    [61, 65],
    [70, 62],
    [77, 63],
    [86, 69],
    [91, 78],
    [91, 102],
  ];
  poly(c, '#343f39', arch);
  c.save();
  c.globalCompositeOperation = 'destination-out';
  poly(c, '#000', [
    [57, 110],
    [57, 81],
    [59, 75],
    [65, 69],
    [71, 67],
    [77, 68],
    [84, 74],
    [87, 81],
    [87, 110],
  ]);
  c.restore();
  for (const [x, y] of [
    [49, 92],
    [49, 82],
    [52, 71],
    [58, 63],
    [67, 59],
    [77, 60],
    [85, 65],
    [90, 73],
    [92, 83],
    [92, 93],
  ]) {
    box(c, stone[1], x, y, 6, 8);
    box(c, stone[3], x, y, 5, 7);
    box(c, stone[4], x, y, 5, 1);
  }
  box(c, stone[0], 5, 49, 134, 4);
  box(c, stone[3], 5, 48, 134, 2);
  for (let x = 4; x < 138; x += 12) {
    masonry(c, x, 40, 8, 9, 83 + x);
    box(c, stone[4], x - 1, 39, 10, 2);
  }
  for (const x of [12, 105]) {
    box(c, stone[0], x, 28, 27, 73);
    masonry(c, x + 1, 29, 25, 70, 19 + x);
    box(c, stone[1], x + 20, 31, 5, 68);
    box(c, stone[2], x + 19, 31, 2, 68);
    box(c, stone[0], x - 3, 26, 33, 6);
    masonry(c, x - 3, 22, 33, 6, 44);
    for (let i = -3; i < 28; i += 9) {
      masonry(c, x + i, 17, 6, 7, 73 + i);
      box(c, stone[4], x + i - 1, 16, 8, 2);
    }
    box(c, stone[1], x + 8, 40, 7, 15);
    box(c, stone[0], x + 10, 42, 3, 12);
    box(c, stone[4], x + 7, 55, 9, 2);
    banner(c, x + 7, 62, 24, '#436684');
    masonry(c, x - 2, 98, 31, 6, 42);
    box(c, stone[4], x - 3, 98, 33, 1);
    line(c, wood[1], x + 12, 1, x + 12, 18);
    poly(c, '#547e96', [
      [x + 13, 2],
      [x + 24, 3],
      [x + 20, 6],
      [x + 26, 8],
      [x + 13, 8],
    ]);
    box(c, gold[3], x + 12, 0, 2, 2);
  }
  box(c, stone[4], 48, 54, 48, 2);
  diamond(c, gold[0], 72, 54, 6);
  diamond(c, gold[2], 72, 53, 4);
}
const propSizes = {
  tree: [68, 84],
  house: [92, 78],
  gate: [144, 110],
  rock: [32, 24],
  bush: [38, 27],
  flowers: [21, 16],
  pine: [52, 84],
  stump: [28, 23],
  sign: [26, 27],
  fence: [43, 19],
  crystal: [22, 32],
  barrel: [19, 24],
  ruin: [44, 48],
};
function smallProp(c, kind, east, v) {
  const r = seeded(v * 431 + 977);
  switch (kind) {
    case 'pine':
      shadow(c, 26, 79, 19, 3);
      box(c, wood[0], 22, 53, 8, 26);
      box(c, wood[2], 24, 66, 3, 13);
      for (let i = 0; i < 4; i++) {
        const y = 67 - i * 13,
          w = 24 - i * 5;
        poly(c, '#29473a', [
          [26, y - 32],
          [26 + w, y - 4],
          [26 + w - 6, y - 5],
          [26 + w - 2, y],
          [26, y + 4],
          [26 - w, y],
          [26 - w + 5, y - 4],
          [26 - w, y - 4],
        ]);
        poly(c, '#43674a', [
          [25, y - 30],
          [29, y - 11],
          [32, y - 6],
          [24, y - 5],
          [21, y - 2],
          [26 - w + 2, y],
        ]);
        for (let k = 0; k < 10; k++) {
          const d = r() * 14;
          box(c, '#688754', 24 - (d * w) / 22 + r() * 4, y - 25 + d * 1.55, 2 + r() * 4, 1);
        }
      }
      break;
    case 'rock':
      shadow(c, 16, 21, 14, 2);
      poly(c, stone[0], [
        [1, 19],
        [4, 11],
        [12, 5],
        [21, 4],
        [27, 10],
        [31, 17],
        [29, 21],
        [12, 23],
        [4, 22],
      ]);
      poly(c, stone[2], [
        [3, 18],
        [6, 11],
        [12, 7],
        [20, 6],
        [24, 10],
        [23, 15],
        [14, 19],
        [5, 20],
      ]);
      poly(c, stone[1], [
        [14, 21],
        [18, 16],
        [25, 10],
        [29, 17],
        [27, 20],
      ]);
      poly(c, stone[3], [
        [7, 13],
        [13, 7],
        [21, 6],
        [17, 11],
        [12, 12],
      ]);
      box(c, '#879667', 8, 17, 8, 2);
      box(c, '#a7ad75', 6, 17, 5, 1);
      line(c, stone[1], 17, 11, 14, 15);
      break;
    case 'bush': {
      const p = east
        ? ['#34503e', '#47694a', '#63834f', '#82995d']
        : ['#34533e', '#4c7047', '#668a4d', '#91a758'];
      shadow(c, 19, 24, 17, 2);
      for (const [x, y, rx, ry] of [
        [8, 17, 7, 6],
        [29, 17, 8, 7],
        [20, 12, 11, 9],
        [16, 19, 9, 5],
      ])
        leafLobe(c, x, y, rx, ry, p, r);
      if (v % 3 === 0)
        for (let j = 0; j < 6; j++) {
          const x = 7 + r() * 23,
            y = 11 + r() * 8;
          box(c, '#aa7156', x, y, 2, 2);
          box(c, '#dbb476', x, y, 1, 1);
        }
      break;
    }
    case 'flowers':
      for (let i = 0; i < 6; i++) {
        const x = 2 + Math.floor(r() * 16),
          y = 2 + Math.floor(r() * 8);
        line(c, '#567344', x, y + 1, x - 1, 14);
        box(c, '#74914d', x - 3, y + 5, 2, 2);
        const petal = ['#f4de93', '#d1c6e0', '#ebbaa2', '#efe9c7'][v % 4];
        sparkle(c, x, y, petal);
        box(c, '#cfa152', x, y, 1, 1);
      }
      break;
    case 'stump':
      shadow(c, 14, 20, 13, 2);
      poly(c, wood[0], [
        [6, 6],
        [20, 6],
        [21, 13],
        [25, 19],
        [21, 20],
        [17, 18],
        [11, 21],
        [10, 18],
        [3, 20],
        [6, 14],
      ]);
      box(c, wood[2], 7, 7, 12, 8);
      line(c, wood[3], 8, 9, 7, 15);
      line(c, wood[1], 15, 9, 15, 16);
      oval(c, wood[1], 13, 7, 9, 4);
      oval(c, wood[4], 13, 6, 7, 3);
      oval(c, wood[2], 13, 6, 4, 2);
      box(c, wood[3], 11, 5, 4, 1);
      break;
    case 'fence':
      for (const y of [5, 11]) {
        box(c, wood[0], 0, y, 43, 4);
        box(c, wood[3], 0, y, 43, 1);
        box(c, wood[2], 0, y + 1, 43, 1);
      }
      for (const x of [2, 35]) {
        box(c, wood[0], x, 1, 5, 17);
        box(c, wood[2], x + 1, 1, 3, 15);
        box(c, wood[4], x + 1, 0, 3, 1);
        box(c, stone[0], x + 2, 6, 1, 1);
      }
      break;
    case 'sign':
      box(c, wood[0], 11, 6, 5, 20);
      box(c, wood[3], 12, 9, 2, 15);
      poly(c, wood[0], [
        [2, 3],
        [21, 3],
        [25, 8],
        [20, 13],
        [2, 13],
      ]);
      poly(c, wood[2], [
        [3, 4],
        [20, 4],
        [23, 8],
        [19, 11],
        [3, 11],
      ]);
      box(c, wood[4], 4, 4, 15, 1);
      box(c, wood[1], 6, 8, 10, 1);
      break;
    case 'barrel':
      oval(c, wood[0], 9, 20, 8, 3);
      oval(c, wood[1], 9, 11, 9, 11);
      box(c, wood[2], 3, 5, 12, 14);
      for (const x of [4, 8, 12]) box(c, wood[3], x, 5, 1, 14);
      for (const y of [7, 15]) {
        box(c, metal[0], 1, y, 16, 3);
        box(c, metal[2], 3, y, 11, 1);
      }
      oval(c, wood[0], 9, 4, 8, 4);
      oval(c, wood[3], 9, 3, 6, 2);
      box(c, wood[1], 4, 3, 10, 1);
      break;
    case 'crystal':
      shadow(c, 11, 29, 10, 2);
      for (const [x, y, s] of [
        [3, 12, 5],
        [14, 11, 5],
        [8, 3, 8],
      ]) {
        poly(c, '#45647a', [
          [x, y + 7],
          [x + s / 2, y],
          [x + s, y + 8],
          [x + s - 1, 26],
          [x + 2, 29],
        ]);
        poly(c, '#89c3c8', [
          [x + 1, y + 8],
          [x + s / 2, y + 1],
          [x + s / 2, 25],
          [x + 2, 27],
        ]);
        line(c, '#d3e7d5', x + s / 2, y + 2, x + 1, y + 9);
      }
      break;
    case 'ruin':
      shadow(c, 21, 44, 20, 3);
      masonry(c, 4, 37, 37, 7, v);
      masonry(c, 9, 30, 26, 7, 65);
      masonry(c, 12, 12, 20, 18, 14);
      masonry(c, 11, 8, 10, 7, 91);
      masonry(c, 20, 5, 10, 10, 47);
      box(c, stone[1], 27, 15, 4, 15);
      box(c, '#72905e', 11, 18, 3, 11);
      box(c, '#92a26a', 10, 16, 7, 2);
      break;
  }
}
// Characters face left on the canonical profile. Mirroring preserves weapon handedness visually.
function blade(c, x, y, long = true, curved = false) {
  line(c, metal[0], x, y, x - 9, y - (long ? 17 : 9), 3);
  line(c, metal[2], x + 1, y, x - 8, y - (long ? 16 : 8), 2);
  line(c, metal[4], x + 1, y - 1, x - 8, y - (long ? 16 : 8));
  if (curved) box(c, metal[4], x - 9, y - 18, 1, 3);
  line(c, gold[0], x - 3, y + 1, x + 4, y - 2, 2);
  line(c, gold[2], x - 3, y, x + 3, y - 2);
  line(c, wood[2], x + 1, y + 2, x + 3, y + 5, 2);
}
function equipment(c, job, x, y) {
  switch (job.weapon) {
    case 'saber':
    case 'sword':
    case 'knife':
      blade(c, x, y, job.weapon !== 'knife', job.weapon === 'saber');
      break;
    case 'staff':
    case 'wand':
      line(c, wood[0], x + 2, 34, x - 2, 12, 2);
      line(c, wood[3], x + 2, 33, x - 2, 12);
      if (job.weapon === 'staff') {
        diamond(c, '#533e70', x - 2, 11, 4);
        diamond(c, '#ae83bf', x - 2, 10, 3);
        box(c, '#edd0e6', x - 3, 8, 2, 2);
      } else {
        box(c, gold[1], x - 3, 8, 3, 9);
        box(c, gold[2], x - 5, 10, 7, 3);
        box(c, gold[3], x - 3, 10, 3, 1);
      }
      break;
    case 'talisman':
      poly(c, '#b19350', [
        [x - 4, y - 8],
        [x + 3, y - 10],
        [x + 5, y - 1],
        [x, y + 1],
      ]);
      poly(c, '#f3d99a', [
        [x - 3, y - 8],
        [x + 2, y - 9],
        [x + 4, y - 2],
        [x, y],
      ]);
      box(c, '#ae6645', x, y - 7, 2, 4);
      box(c, '#ae6645', x - 1, y - 5, 4, 1);
      break;
    case 'fan':
      poly(c, '#936754', [
        [x, y],
        [x - 8, y - 5],
        [x - 7, y - 9],
        [x - 2, y - 12],
        [x + 4, y - 10],
        [x + 5, y - 7],
      ]);
      poly(c, '#ead5bb', [
        [x, y - 1],
        [x - 7, y - 6],
        [x - 5, y - 9],
        [x - 2, y - 11],
        [x + 3, y - 9],
        [x + 3, y - 7],
      ]);
      line(c, wood[3], x, y - 1, x - 3, y - 9);
      line(c, wood[3], x, y - 1, x + 1, y - 8);
      break;
  }
}
function person(c, kind, dir, frame) {
  const job = jobs[kind] || jobs.knight,
    p = job.cloth,
    h = job.hair;
  const side = dir === 2 || dir === 6,
    diag = dir % 2 === 1,
    back = dir >= 3 && dir <= 5;
  if (dir > 4) {
    c.translate(38, 0);
    c.scale(-1, 1);
  }
  shadow(c, 19, 37, 11, 2);
  const step = [0, -1, 0, 1][frame % 4],
    bob = frame % 2 === 1 ? -1 : 0;
  c.translate(0, bob);
  const head = side ? -3 : diag ? -1 : 0;
  // Boots, heel and reflected light are distinct from the cloak silhouette.
  for (const [x, dy] of [
    [14, step],
    [21, -step],
  ]) {
    box(c, ink, x, 29, 5, 7 + dy);
    box(c, wood[1], x + 1, 31, 3, 3 + dy);
    box(c, wood[0], x - 1, 35 + dy, 6, 2);
    box(c, wood[3], x, 34 + dy, 3, 1);
  }
  poly(c, ink, [
    [13, 17],
    [23, 16],
    [27, 20],
    [27, 27],
    [30, 31],
    [25, 34],
    [19, 32],
    [15, 34],
    [9, 31],
    [12, 26],
  ]);
  poly(c, p[1], [
    [14, 18],
    [23, 18],
    [25, 21],
    [26, 28],
    [28, 31],
    [24, 32],
    [20, 30],
    [15, 32],
    [11, 30],
  ]);
  poly(c, p[2], [
    [15, 19],
    [22, 18],
    [24, 22],
    [23, 28],
    [26, 31],
    [22, 30],
    [18, 29],
    [15, 31],
    [13, 30],
  ]);
  if (!back) {
    if (kind === 'knight') {
      poly(c, metal[1], [
        [14, 19],
        [23, 19],
        [24, 24],
        [22, 28],
        [15, 27],
        [13, 23],
      ]);
      box(c, metal[2], 15, 20, 7, 3);
      box(c, metal[3], 15, 20, 5, 1);
      for (let x = 14; x < 24; x += 3) box(c, metal[3], x, 24, 2, 1);
    } else {
      line(c, p[3], 14, 18, 20, 25, 2);
      line(c, p[0], 22, 19, 18, 24);
      line(c, p[3], 23, 19, 19, 24);
    }
    box(c, wood[0], 14, 27, 10, 2);
    box(c, gold[2], 18, 27, 3, 2);
  } else {
    poly(c, p[1], [
      [13, 18],
      [24, 17],
      [25, 23],
      [28, 31],
      [24, 32],
      [20, 30],
      [15, 32],
      [11, 31],
      [14, 25],
    ]);
    line(c, p[3], 14, 19, 13, 27);
    line(c, p[0], 22, 20, 24, 29);
    box(c, p[2], 16, 24, 2, 6);
  }
  if (!back || diag) equipment(c, job, 9, 25 + step);
  for (const x of [10, 23]) {
    box(c, p[0], x, 20, 5, 6);
    box(c, kind === 'knight' ? metal[2] : p[2], x, 20, 4, 4);
    box(c, p[3], x, 20, 3, 1);
    box(c, skin[0], x + (x === 10 ? -1 : 1), 25 + step, 4, 4);
    box(c, skin[2], x + (x === 10 ? -1 : 1), 25 + step, 3, 2);
  }
  if (kind === 'knight' && !back) {
    poly(c, metal[0], [
      [24, 23],
      [31, 22],
      [32, 24],
      [31, 30],
      [27, 33],
      [24, 30],
    ]);
    poly(c, metal[2], [
      [25, 24],
      [30, 23],
      [31, 25],
      [30, 29],
      [27, 31],
      [25, 29],
    ]);
    poly(c, p[1], [
      [26, 25],
      [30, 24],
      [29, 29],
      [27, 30],
      [26, 28],
    ]);
    box(c, gold[2], 27, 25, 1, 4);
  }
  c.translate(head, 0);
  poly(c, h[0], [
    [12, 9],
    [14, 5],
    [21, 4],
    [25, 7],
    [26, 11],
    [25, 16],
    [22, 19],
    [16, 19],
    [12, 16],
  ]);
  if (!back) {
    poly(c, skin[1], [
      [13, 10],
      [23, 9],
      [25, 12],
      [24, 16],
      [21, 18],
      [17, 18],
      [13, 15],
    ]);
    box(c, skin[2], 14, 11, 9, 4);
    box(c, skin[3], 14, 11, 7, 2);
    box(c, skin[2], 16, 14, 6, 3);
    if (side) {
      box(c, skin[2], 11, 13, 3, 2);
      box(c, ink, 14, 12, 2, 2);
    } else {
      box(c, ink, 14 - (diag ? 1 : 0), 12, 2, 2);
      box(c, ink, 20 - (diag ? 1 : 0), 12, 2, 2);
      box(c, skin[3], 17, 14, 2, 1);
    }
    box(c, skin[0], 17 - (side ? 2 : 0), 16, 3, 1);
    box(c, skin[2], 23, 13, 2, 2);
  } else {
    box(c, h[1], 14, 10, 10, 7);
    box(c, h[2], 14, 11, 3, 4);
  }
  if (job.head === 'helm') {
    poly(c, metal[0], [
      [11, 10],
      [13, 5],
      [18, 3],
      [23, 4],
      [26, 7],
      [26, 13],
      [23, 14],
      [22, 10],
      [15, 10],
      [13, 13],
      [11, 13],
    ]);
    poly(c, metal[1], [
      [12, 10],
      [14, 6],
      [19, 4],
      [23, 5],
      [25, 8],
      [25, 11],
      [22, 9],
      [15, 9],
    ]);
    box(c, metal[2], 15, 6, 7, 2);
    box(c, metal[3], 15, 6, 4, 1);
    box(c, gold[2], 12, 10, 12, 1);
    box(c, metal[2], 23, 10, 2, 5);
    poly(c, p[1], [
      [16, 5],
      [17, 2],
      [22, 1],
      [24, 2],
      [26, 2],
      [24, 4],
      [20, 3],
      [18, 5],
    ]);
    box(c, p[3], 18, 2, 5, 1);
  } else if (job.head === 'hat' || job.head === 'mitre') {
    const hat = job.head === 'hat';
    poly(c, p[0], [
      [10, 10],
      [14, 8],
      [16, 3],
      [hat ? 23 : 20, 0],
      [24, 8],
      [28, 11],
      [24, 12],
      [14, 12],
    ]);
    poly(c, p[2], [
      [12, 10],
      [16, 8],
      [17, 4],
      [hat ? 22 : 20, 2],
      [23, 8],
      [25, 10],
    ]);
    box(c, gold[2], 15, 8, 9, 2);
    box(c, p[3], 17, 4, 2, 3);
  } else if (job.head === 'hood' || job.head === 'wrap') {
    poly(c, p[0], [
      [10, 11],
      [12, 6],
      [16, 3],
      [23, 4],
      [26, 8],
      [26, 16],
      [24, 19],
      [22, 16],
      [23, 10],
      [17, 9],
      [12, 13],
    ]);
    poly(c, p[2], [
      [12, 10],
      [14, 6],
      [18, 4],
      [22, 5],
      [24, 8],
      [18, 7],
    ]);
    if (!back) {
      box(c, p[1], 13, 15, 11, 3);
      box(c, p[2], 13, 15, 6, 1);
    }
  } else {
    poly(c, h[0], [
      [11, 12],
      [12, 7],
      [16, 4],
      [22, 4],
      [26, 8],
      [25, 16],
      [24, 18],
      [22, 15],
      [23, 10],
      [19, 9],
      [17, 11],
      [16, 9],
      [13, 12],
    ]);
    poly(c, h[1], [
      [13, 8],
      [16, 5],
      [21, 5],
      [24, 7],
      [20, 7],
      [18, 8],
      [16, 7],
    ]);
    box(c, h[2], 15, 6, 4, 1);
    if (job.head === 'pin') {
      oval(c, h[0], 23, 6, 4, 4);
      line(c, gold[2], 20, 7, 28, 3);
      box(c, p[3], 26, 2, 2, 2);
    } else {
      oval(c, h[0], 19, 4, 4, 3);
      box(c, job.head === 'crown' ? gold[2] : p[2], 16, 5, 7, 1);
      if (job.head === 'crown') box(c, gold[2], 18, 0, 2, 3);
    }
  }
}
function creature(c, kind, dir, frame, east) {
  if (dir > 4) {
    c.translate(38, 0);
    c.scale(-1, 1);
  }
  const bob = frame % 2,
    step = [0, 1, 0, -1][frame % 4],
    back = dir >= 3 && dir <= 5;
  const front = dir === 0 || dir === 4,
    side = dir === 2 || dir === 6;
  shadow(c, 19, 37, kind === 'slime' ? 10 : 14, 2);
  c.translate(0, -bob);
  if (kind === 'slime') {
    const p = east
      ? ['#384f4d', '#5c8784', '#86b4a2', '#c0cf9c']
      : ['#3e6147', '#648c54', '#9dbd6c', '#e2e5a1'];
    oval(c, p[0], 19, 30, 11, 7);
    oval(c, p[1], 19, 28, 10, 8);
    oval(c, p[2], 17, 26, 7, 6);
    box(c, p[3], 14, 22, 4, 2);
    if (!back) {
      const x = front ? 16 : 14;
      box(c, ink, x - 1, 29, 2, 3);
      if (!side) box(c, ink, x + 6, 29, 2, 3);
      box(c, p[3], x - 1, 29, 1, 1);
    } else {
      box(c, p[2], front ? 17 : 21, 29, 4, 2);
      box(c, p[3], front ? 18 : 22, 28, 2, 1);
    }
    return;
  }
  const wolf = kind === 'wolf';
  const p = wolf
    ? east
      ? ['#414b50', '#68757a', '#929b96', '#c0c2aa']
      : ['#38464a', '#627274', '#89958d', '#c5c3a4']
    : east
      ? ['#503e34', '#806447', '#a8875c', '#d2ad76']
      : ['#503e37', '#795847', '#a57655', '#cca780'];
  const bodyX = front ? 20 : 22,
    bodyW = front ? 8 : 11,
    bodyY = front ? 25 : 26;
  // Tail opposite the muzzle makes diagonal, side and rear silhouettes readable.
  if (!front) {
    const tailY = back ? 19 : 24;
    poly(c, p[0], [
      [26, 26],
      [30, tailY],
      [34, tailY - 7],
      [36, tailY - 9],
      [36, tailY - 1],
      [32, tailY + 4],
      [27, 29],
    ]);
    poly(c, p[2], [
      [28, 26],
      [32, tailY],
      [35, tailY - 5],
      [34, tailY],
      [31, tailY + 3],
    ]);
  }
  for (const [x, d] of [
    [bodyX - bodyW + 2, step],
    [bodyX + bodyW - 4, -step],
    [bodyX - 2, -step],
  ]) {
    box(c, p[0], x, 28, 4, 7 + d);
    box(c, p[1], x + 1, 28, 2, 5 + d);
    box(c, p[0], x - 1, 34 + d, 5, 2);
  }
  oval(c, p[0], bodyX, bodyY, bodyW + 1, 8);
  oval(c, p[1], bodyX, bodyY - 1, bodyW, 7);
  oval(c, p[2], bodyX - 1, bodyY - 3, bodyW - 2, 4);
  box(c, p[3], bodyX - 4, bodyY - 6, 5, 1);
  const hx = front ? 19 : side ? 9 : 12,
    hy = back ? 18 : 24;
  for (const x of [hx - 5, hx + 2]) {
    poly(c, p[0], [
      [x - 1, hy - 2],
      [x, hy - (wolf ? 11 : 8)],
      [x + 5, hy - 4],
      [x + 4, hy],
    ]);
    poly(c, p[2], [
      [x, hy - 3],
      [x + 1, hy - 8],
      [x + 3, hy - 4],
    ]);
  }
  oval(c, p[0], hx, hy + 1, 7, 7);
  oval(c, p[2], hx, hy, 6, 6);
  if (wolf)
    poly(c, p[3], [
      [hx - 5, hy + 1],
      [hx - 2, hy + 2],
      [hx + 1, hy + 2],
      [hx + 6, hy],
      [hx + 4, hy + 5],
      [hx, hy + 8],
      [hx - 3, hy + 6],
    ]);
  if (!back) {
    const fx = front ? hx : hx - 3;
    if (wolf) {
      box(c, p[3], fx - 3, hy + 2, 6, 3);
      box(c, ink, fx - 2, hy + 2, 3, 2);
    } else {
      oval(c, '#825b4b', fx, hy + 4, 5, 3);
      box(c, '#bd8a6c', fx - 3, hy + 2, 6, 2);
      box(c, p[0], fx - 2, hy + 4, 1, 1);
      box(c, p[0], fx + 1, hy + 4, 1, 1);
      box(c, '#e1cea2', fx + 3, hy + 3, 2, 3);
      if (front) box(c, '#e1cea2', fx - 4, hy + 3, 2, 3);
    }
    box(c, ink, fx - 4, hy - 1, 2, 2);
    if (!side) box(c, ink, fx + 3, hy - 1, 2, 2);
    box(c, '#e2b974', fx - 4, hy - 1, 1, 1);
  } else {
    poly(c, p[1], [
      [hx - 6, hy + 1],
      [hx - 2, hy + 2],
      [hx + 1, hy + 4],
      [hx + 6, hy + 1],
      [hx + 4, hy + 6],
      [hx, hy + 8],
    ]);
    if (front)
      poly(c, p[0], [
        [18, 27],
        [23, 27],
        [22, 33],
        [19, 36],
        [17, 33],
      ]);
  }
}
function portrait(c, kind) {
  const job = jobs[kind] || jobs.knight,
    p = job.cloth,
    h = job.hair;
  box(c, '#263b3d', 0, 0, 48, 48);
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const v = ((x - 20) / 33) ** 2 + ((y - 20) / 35) ** 2;
      if (v + (x % 2 === y % 2 ? 0.06 : 0) < 1) box(c, v < 0.46 ? '#536460' : '#405454', x, y, 1, 1);
    }
  // Three-quarter bust: cropped pauldrons and collar frame the lit face.
  poly(c, ink, [
    [0, 48],
    [2, 39],
    [10, 34],
    [17, 32],
    [21, 30],
    [29, 30],
    [33, 31],
    [43, 34],
    [48, 40],
    [48, 48],
  ]);
  poly(c, p[1], [
    [0, 48],
    [4, 39],
    [15, 34],
    [23, 32],
    [31, 32],
    [45, 36],
    [48, 42],
    [48, 48],
  ]);
  poly(c, p[2], [
    [0, 47],
    [4, 39],
    [14, 36],
    [18, 35],
    [13, 42],
    [8, 45],
    [5, 48],
  ]);
  poly(c, p[0], [
    [11, 48],
    [16, 36],
    [22, 34],
    [32, 33],
    [39, 37],
    [42, 48],
  ]);
  poly(c, p[2], [
    [16, 37],
    [20, 33],
    [30, 32],
    [37, 35],
    [33, 39],
    [29, 44],
    [25, 41],
    [22, 42],
  ]);
  line(c, p[3], 17, 36, 23, 40, 2);
  line(c, p[1], 24, 40, 27, 43);
  line(c, p[3], 34, 35, 29, 40, 2);
  if (kind === 'knight') {
    for (const [x, y] of [
      [1, 38],
      [34, 36],
    ]) {
      poly(c, metal[0], [
        [x, y + 6],
        [x + 2, y + 1],
        [x + 8, y - 2],
        [x + 12, y],
        [x + 13, y + 5],
        [x + 9, y + 7],
        [x + 3, y + 8],
      ]);
      poly(c, metal[2], [
        [x + 1, y + 5],
        [x + 3, y + 1],
        [x + 8, y - 1],
        [x + 11, y + 1],
        [x + 11, y + 3],
        [x + 5, y + 6],
      ]);
      line(c, metal[3], x + 3, y + 2, x + 8, y, 2);
      line(c, gold[2], x + 2, y + 7, x + 11, y + 4);
    }
    for (let y = 43; y < 48; y += 3)
      for (let x = 18 + (y % 2) * 2; x < 31; x += 4) box(c, metal[2], x, y, 3, 1);
  }
  poly(c, skin[0], [
    [19, 26],
    [29, 24],
    [31, 33],
    [27, 37],
    [21, 36],
    [18, 33],
  ]);
  poly(c, skin[1], [
    [21, 27],
    [28, 26],
    [29, 33],
    [26, 35],
    [22, 34],
  ]);
  poly(c, h[0], [
    [11, 13],
    [14, 9],
    [21, 6],
    [30, 6],
    [36, 10],
    [37, 18],
    [35, 26],
    [31, 30],
    [27, 32],
    [19, 30],
    [14, 24],
    [12, 19],
  ]);
  poly(c, skin[1], [
    [15, 13],
    [24, 10],
    [31, 12],
    [34, 16],
    [33, 21],
    [30, 25],
    [29, 29],
    [23, 32],
    [19, 31],
    [15, 27],
    [14, 23],
    [12, 22],
    [13, 19],
  ]);
  poly(c, skin[2], [
    [15, 15],
    [25, 12],
    [30, 14],
    [29, 19],
    [27, 22],
    [30, 24],
    [28, 28],
    [23, 31],
    [19, 30],
    [15, 26],
    [15, 23],
    [13, 22],
    [15, 19],
  ]);
  poly(c, skin[3], [
    [15, 15],
    [23, 13],
    [29, 14],
    [28, 17],
    [22, 17],
    [20, 19],
    [17, 19],
    [15, 18],
  ]);
  box(c, skin[3], 15, 23, 5, 3);
  box(c, skin[3], 19, 25, 4, 2);
  box(c, skin[3], 20, 29, 4, 1);
  poly(c, skin[1], [
    [20, 19],
    [22, 18],
    [21, 22],
    [23, 24],
    [20, 25],
    [18, 24],
  ]);
  box(c, skin[3], 19, 22, 2, 2);
  box(c, skin[4], 19, 23, 2, 1);
  box(c, h[0], 14, 18, 4, 1);
  box(c, h[0], 23, 17, 6, 1);
  box(c, '#ebe1c1', 14, 20, 4, 2);
  box(c, '#ebe1c1', 23, 19, 5, 2);
  box(c, '#344241', 15, 20, 2, 2);
  box(c, '#344241', 24, 19, 2, 2);
  box(c, skin[0], 18, 27, 6, 1);
  box(c, skin[3], 19, 28, 4, 1);
  oval(c, skin[1], 32, 21, 3, 4);
  box(c, skin[2], 31, 19, 3, 4);
  box(c, skin[0], 32, 21, 1, 2);
  if (job.head === 'helm') {
    poly(c, metal[0], [
      [9, 17],
      [11, 11],
      [14, 7],
      [22, 4],
      [29, 5],
      [34, 7],
      [37, 12],
      [37, 20],
      [34, 24],
      [30, 25],
      [29, 21],
      [30, 15],
      [23, 14],
      [16, 16],
      [13, 18],
    ]);
    poly(c, metal[1], [
      [10, 16],
      [13, 10],
      [18, 7],
      [24, 5],
      [31, 7],
      [35, 10],
      [35, 17],
      [32, 20],
      [31, 15],
      [22, 13],
      [15, 15],
    ]);
    poly(c, metal[2], [
      [12, 15],
      [14, 10],
      [20, 7],
      [26, 6],
      [30, 8],
      [28, 12],
      [21, 12],
      [16, 14],
    ]);
    line(c, metal[3], 14, 12, 19, 9, 2);
    line(c, metal[4], 17, 10, 22, 8);
    line(c, gold[0], 10, 17, 22, 13, 2);
    line(c, gold[2], 10, 16, 22, 12);
    line(c, gold[2], 22, 12, 32, 14);
    poly(c, metal[2], [
      [31, 16],
      [35, 14],
      [34, 21],
      [31, 25],
      [30, 23],
    ]);
    line(c, metal[3], 32, 18, 31, 22);
    poly(c, p[0], [
      [18, 7],
      [20, 3],
      [25, 1],
      [31, 1],
      [35, 3],
      [40, 2],
      [38, 6],
      [34, 7],
      [29, 5],
      [25, 5],
      [21, 8],
    ]);
    poly(c, p[2], [
      [20, 6],
      [22, 3],
      [28, 2],
      [34, 4],
      [38, 3],
      [34, 6],
      [28, 4],
      [24, 4],
    ]);
    box(c, p[3], 23, 3, 5, 1);
  } else if (job.head === 'hat' || job.head === 'mitre') {
    const wizard = job.head === 'hat';
    poly(c, p[0], [
      [5, 17],
      [12, 12],
      [16, 5],
      [wizard ? 29 : 23, 0],
      [32, 10],
      [41, 15],
      [40, 18],
      [33, 18],
      [28, 15],
      [19, 15],
      [12, 19],
      [6, 20],
    ]);
    poly(c, p[2], [
      [8, 17],
      [16, 12],
      [18, 6],
      [wizard ? 28 : 23, 2],
      [30, 10],
      [37, 15],
      [32, 16],
      [27, 13],
      [20, 13],
    ]);
    line(c, gold[2], 15, 12, 23, 10, 2);
    line(c, gold[1], 23, 10, 31, 12, 2);
    diamond(c, gold[2], 23, 10, 3);
    diamond(c, '#8cb8b5', 23, 10, 1);
  } else if (job.head === 'hood' || job.head === 'wrap') {
    poly(c, p[0], [
      [8, 17],
      [11, 10],
      [17, 5],
      [23, 3],
      [31, 4],
      [37, 9],
      [38, 19],
      [36, 27],
      [38, 31],
      [32, 34],
      [28, 30],
      [31, 24],
      [33, 17],
      [27, 13],
      [20, 12],
      [15, 14],
      [12, 20],
      [10, 24],
    ]);
    poly(c, p[1], [
      [9, 17],
      [13, 10],
      [20, 5],
      [27, 5],
      [33, 7],
      [36, 11],
      [35, 17],
      [30, 13],
      [22, 10],
      [15, 13],
      [10, 21],
    ]);
    line(c, p[2], 12, 12, 20, 7, 2);
    box(c, p[3], 18, 8, 3, 1);
    poly(c, p[0], [
      [13, 23],
      [17, 24],
      [22, 25],
      [29, 22],
      [33, 19],
      [31, 28],
      [27, 32],
      [21, 33],
      [17, 30],
    ]);
    poly(c, p[2], [
      [14, 24],
      [20, 26],
      [26, 25],
      [31, 22],
      [29, 25],
      [23, 28],
      [18, 27],
    ]);
  } else {
    poly(c, h[0], [
      [10, 17],
      [11, 10],
      [16, 7],
      [24, 5],
      [31, 6],
      [35, 9],
      [37, 14],
      [36, 23],
      [33, 28],
      [29, 29],
      [31, 22],
      [31, 16],
      [25, 12],
      [23, 16],
      [22, 13],
      [18, 15],
      [17, 14],
      [13, 17],
      [12, 21],
    ]);
    poly(c, h[1], [
      [12, 14],
      [14, 10],
      [18, 8],
      [25, 7],
      [31, 8],
      [33, 10],
      [26, 9],
      [21, 11],
      [17, 11],
    ]);
    line(c, h[2], 14, 12, 20, 9);
    oval(c, h[0], 27, 5, 6, 4);
    box(c, h[1], 24, 3, 6, 2);
    line(c, job.head === 'crown' ? gold[2] : p[2], 21, 6, 30, 7, 2);
    if (job.head === 'pin') {
      line(c, gold[2], 21, 8, 36, 2, 2);
      sparkle(c, 35, 3, '#e6b4a7');
    }
    if (job.head === 'crown') {
      box(c, gold[1], 23, 1, 8, 4);
      box(c, gold[3], 25, 0, 2, 4);
      box(c, gold[2], 29, 0, 2, 3);
    }
  }
  diamond(c, gold[0], 30, 39, 3);
  diamond(c, gold[2], 30, 38, 2);
  box(c, gold[3], 29, 37, 2, 1);
}
function potion(c, blue) {
  const p = blue
    ? ['#334e71', '#44779f', '#65a8ce', '#a3d9e4']
    : ['#683a41', '#aa5052', '#d47869', '#ffc1a1'];
  poly(c, '#26333a', [
    [9, 2],
    [15, 2],
    [16, 5],
    [15, 6],
    [15, 10],
    [19, 14],
    [20, 19],
    [17, 22],
    [7, 22],
    [4, 19],
    [5, 14],
    [9, 10],
  ]);
  poly(c, '#a7babe', [
    [10, 6],
    [14, 6],
    [14, 11],
    [18, 14],
    [19, 18],
    [16, 21],
    [8, 21],
    [5, 18],
    [7, 13],
    [10, 10],
  ]);
  poly(c, p[0], [
    [8, 13],
    [12, 14],
    [16, 13],
    [18, 16],
    [18, 19],
    [15, 21],
    [8, 20],
    [6, 18],
    [7, 15],
  ]);
  poly(c, p[1], [
    [8, 14],
    [12, 15],
    [16, 14],
    [17, 16],
    [16, 19],
    [9, 20],
    [7, 17],
  ]);
  box(c, p[2], 8, 14, 7, 2);
  box(c, p[3], 8, 16, 2, 2);
  box(c, '#e7e0c8', 11, 7, 1, 4);
  box(c, wood[0], 9, 2, 6, 4);
  box(c, wood[3], 10, 2, 4, 3);
  box(c, wood[4], 10, 2, 3, 1);
  box(c, gold[1], 8, 5, 8, 2);
  box(c, gold[3], 9, 5, 6, 1);
}
function iconSword(c, col) {
  poly(c, '#343a42', [
    [3, 19],
    [7, 14],
    [5, 12],
    [7, 10],
    [10, 12],
    [17, 4],
    [22, 2],
    [21, 8],
    [13, 16],
    [15, 18],
    [13, 20],
    [10, 17],
    [5, 22],
    [3, 22],
  ]);
  poly(c, col, [
    [9, 13],
    [18, 4],
    [21, 3],
    [20, 7],
    [12, 15],
  ]);
  line(c, '#eee9d4', 10, 13, 20, 4);
  line(c, '#647f85', 12, 14, 20, 6);
  line(c, gold[1], 6, 11, 14, 19, 2);
  line(c, gold[3], 6, 11, 13, 18);
  line(c, wood[3], 5, 19, 9, 15, 2);
  box(c, gold[2], 3, 20, 3, 2);
}
function quickIcon(c, slot, kind) {
  const job = jobs[kind] || jobs.knight;
  switch (slot) {
    case 0:
      if (['staff', 'wand', 'fan', 'talisman'].includes(job.weapon)) {
        c.save();
        c.translate(0, -6);
        equipment(c, job, 15, 25);
        c.restore();
        sparkle(c, 8, 9, gold[3]);
        break;
      }
      iconSword(c, metal[2]);
      break;
    case 1:
      poly(c, '#356382', [
        [1, 20],
        [5, 15],
        [15, 6],
        [22, 3],
        [19, 6],
        [9, 15],
      ]);
      poly(c, '#79b9cf', [
        [3, 18],
        [10, 10],
        [20, 4],
        [15, 9],
        [6, 17],
      ]);
      poly(c, '#d7e9cf', [
        [5, 16],
        [14, 7],
        [18, 6],
        [12, 11],
      ]);
      poly(c, '#8bb9bb', [
        [3, 21],
        [10, 17],
        [19, 10],
        [16, 14],
        [9, 19],
      ]);
      sparkle(c, 18, 5, '#fff2ca');
      sparkle(c, 5, 12, '#7e9dbe');
      break;
    case 2:
      poly(c, '#86422e', [
        [3, 18],
        [4, 12],
        [7, 14],
        [10, 6],
        [10, 11],
        [16, 2],
        [16, 9],
        [19, 7],
        [18, 13],
        [21, 12],
        [20, 17],
        [16, 21],
        [8, 22],
      ]);
      poly(c, '#d47339', [
        [5, 17],
        [8, 13],
        [8, 16],
        [14, 7],
        [13, 14],
        [17, 12],
        [17, 17],
        [13, 20],
        [8, 20],
      ]);
      poly(c, '#f0b75c', [
        [7, 18],
        [11, 15],
        [12, 12],
        [13, 16],
        [15, 15],
        [14, 18],
        [10, 20],
      ]);
      box(c, '#ffdf98', 9, 17, 3, 2);
      box(c, '#dc9954', 6, 8, 1, 2);
      box(c, '#e5bb75', 18, 4, 1, 2);
      break;
    case 3:
      poly(c, '#a18a5b', [
        [4, 4],
        [12, 2],
        [20, 4],
        [19, 13],
        [16, 18],
        [12, 22],
        [7, 17],
        [5, 13],
      ]);
      poly(c, '#e1d8ac', [
        [5, 5],
        [12, 3],
        [19, 5],
        [18, 13],
        [14, 18],
        [12, 20],
        [8, 16],
        [6, 12],
      ]);
      poly(c, '#517876', [
        [7, 6],
        [12, 5],
        [17, 6],
        [16, 13],
        [12, 17],
        [9, 14],
      ]);
      box(c, '#bdc79a', 11, 7, 2, 8);
      box(c, '#bdc79a', 9, 10, 6, 2);
      box(c, '#f0e7b8', 11, 7, 1, 4);
      break;
    case 4:
      poly(c, '#5c7b71', [
        [2, 19],
        [9, 16],
        [15, 9],
        [22, 4],
        [20, 10],
        [16, 15],
        [11, 18],
      ]);
      for (let i = 0; i < 3; i++) {
        poly(c, ['#afc9ab', '#92b7a5', '#6b9b94'][i], [
          [3 + i * 3, 18 - i],
          [5 + i * 3, 10 - i * 2],
          [10 + i * 3, 6 - i * 2],
          [9 + i * 3, 13 - i],
          [6 + i * 3, 18 - i],
        ]);
      }
      line(c, '#d9ddab', 4, 19, 17, 8);
      box(c, '#789f95', 1, 21, 4, 1);
      break;
    case 5:
      poly(c, '#9c7c43', [
        [12, 1],
        [15, 7],
        [21, 6],
        [18, 11],
        [23, 14],
        [16, 15],
        [15, 21],
        [11, 17],
        [6, 22],
        [7, 15],
        [2, 14],
        [8, 10],
        [6, 5],
        [11, 7],
      ]);
      poly(c, '#e4c471', [
        [12, 3],
        [14, 9],
        [19, 8],
        [16, 12],
        [19, 14],
        [14, 14],
        [14, 18],
        [11, 15],
        [8, 18],
        [9, 14],
        [5, 13],
        [10, 10],
        [9, 7],
        [12, 9],
      ]);
      diamond(c, '#f5e2a0', 12, 12, 3);
      break;
    case 6:
      poly(c, '#574a45', [
        [4, 7],
        [16, 3],
        [20, 5],
        [20, 17],
        [8, 22],
        [4, 19],
      ]);
      poly(c, '#bd9a69', [
        [5, 8],
        [16, 4],
        [19, 5],
        [8, 10],
      ]);
      poly(c, '#8a5d51', [
        [8, 11],
        [19, 6],
        [19, 16],
        [8, 21],
      ]);
      line(c, '#cea47b', 10, 11, 17, 8);
      line(c, '#cea47b', 10, 17, 17, 14);
      diamond(c, '#c4a16b', 14, 13, 2);
      box(c, '#e2c496', 5, 10, 2, 8);
      break;
    case 7:
      poly(c, '#795f45', [
        [5, 4],
        [17, 3],
        [20, 5],
        [20, 8],
        [18, 9],
        [18, 16],
        [16, 20],
        [5, 21],
        [3, 19],
        [3, 16],
        [6, 15],
      ]);
      poly(c, '#ceb087', [
        [7, 5],
        [18, 4],
        [19, 6],
        [16, 8],
        [16, 16],
        [14, 19],
        [5, 19],
        [7, 15],
      ]);
      line(c, '#f1d79f', 7, 5, 17, 4);
      box(c, '#947057', 9, 9, 6, 1);
      box(c, '#997555', 9, 12, 5, 1);
      box(c, gold[2], 6, 17, 9, 2);
      box(c, '#f1d79f', 5, 17, 6, 1);
      break;
    case 8:
    case 9:
      potion(c, slot === 9);
      break;
  }
}

export class PixelGenerator {
  constructor() {
    this.cache = new Map();
  }
  cached(key, w, h, draw) {
    if (!this.cache.has(key)) this.cache.set(key, art(w, h, draw));
    return this.cache.get(key);
  }
  tile(east = false, index = 0) {
    const v = (index >>> 0) % 24;
    return this.cached('tile/' + east + '/' + v, 24, 24, (c) => grass(c, east, v));
  }
  actor(kind = 'knight', dir = 0, frame = 0, east = false) {
    const d = ((dir % 8) + 8) % 8,
      f = ((frame % 4) + 4) % 4;
    return this.cached([kind, d, f, east].join('/'), 38, 40, (c) => {
      if (kind === 'wolf' || kind === 'slime' || kind === 'boar') creature(c, kind, d, f, east);
      else person(c, kind, d, f);
    });
  }
  prop(kind, east = false, variant = 0) {
    const v = (variant >>> 0) % 16,
      s = kind === 'tree' && east ? [54, 88] : propSizes[kind] || [1, 1];
    return this.cached(['prop', kind, east, v].join('/'), s[0], s[1], (c) => {
      switch (kind) {
        case 'tree':
          if (east) bamboo(c, v);
          else oak(c, v);
          break;
        case 'house':
          house(c, east, v);
          break;
        case 'gate':
          gate(c, east, v);
          break;
        default:
          smallProp(c, kind, east, v);
      }
    });
  }
  icon(slot, job = 'knight') {
    return this.cached('icon/' + job + '/' + slot, 24, 24, (c) => quickIcon(c, slot, job));
  }
  portrait(job = 'knight') {
    return this.cached('portrait/' + job, 48, 48, (c) => portrait(c, job));
  }
}
