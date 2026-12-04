const WIDTH = 960;
const HEIGHT = 640;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const makeCanvas = (width, height) =>
  Object.assign(document.createElement('canvas'), { width, height });
const rgb = (value) => [(value >> 16) & 255, (value >> 8) & 255, value & 255];

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function field(seed) {
  const random = randomSource(seed);
  const grid = Float32Array.from({ length: 128 * 128 }, random);
  return (x, y, scale) => {
    x /= scale;
    y /= scale;
    let i = Math.floor(x),
      j = Math.floor(y);
    let a = x - i,
      b = y - j;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    i &= 127;
    j &= 127;
    const p = j * 128,
      q = ((j + 1) & 127) * 128,
      k = (i + 1) & 127;
    const top = grid[p + i] * (1 - a) + grid[p + k] * a;
    const bottom = grid[q + i] * (1 - a) + grid[q + k] * a;
    return top * (1 - b) + bottom * b;
  };
}

// Sample smooth trails into a signed distance field. A negative distance is inside the trail.
function paintTrail(distances, knots, halfWidth) {
  const points = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[Math.max(i - 1, 0)],
      b = knots[i],
      c = knots[i + 1],
      d = knots[Math.min(i + 2, knots.length - 1)];
    const divisions = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 10);
    for (let s = 0; s < divisions; s++) {
      const t = s / divisions;
      points.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (-a[k] + c[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t),
        ),
      );
    }
  }
  points.push(knots[knots.length - 1]);
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      dx = bx - ax,
      dy = by - ay,
      len = dx * dx + dy * dy || 1,
      r = halfWidth + 8;
    for (
      let y = Math.max(0, Math.floor(Math.min(ay, by) - r));
      y <= Math.min(HEIGHT - 1, Math.ceil(Math.max(ay, by) + r));
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(Math.min(ax, bx) - r));
        x <= Math.min(WIDTH - 1, Math.ceil(Math.max(ax, bx) + r));
        x++
      ) {
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / len, 0, 1);
        const v = Math.hypot(x - ax - t * dx, y - ay - t * dy) - halfWidth,
          index = y * WIDTH + x;
        if (v < distances[index]) distances[index] = v;
      }
    }
  }
}

function fence(width, east) {
  const c = makeCanvas(width, 16),
    g = c.getContext('2d');
  const wood = east ? '#806d48' : '#885d3d',
    bright = east ? '#c4ae75' : '#c79862';
  g.fillStyle = '#525d49';
  g.fillRect(0, 13, width, 2);
  for (const y of [5, 10]) {
    g.fillStyle = '#4f463b';
    g.fillRect(1, y, width - 2, 3);
    g.fillStyle = wood;
    g.fillRect(1, y, width - 2, 2);
    g.fillStyle = bright;
    g.fillRect(2, y, width - 4, 1);
  }
  for (let i = 0; i < width; i += 17) {
    g.fillStyle = '#564635';
    g.fillRect(i, 2, 5, 13);
    g.fillStyle = wood;
    g.fillRect(i, 1, 4, 13);
    g.fillStyle = bright;
    g.fillRect(i + 1, 0, 2, 12);
    g.fillStyle = east ? '#605440' : '#514738';
    g.fillRect(i, 5, 4, 1);
    g.fillRect(i, 9, 4, 1);
  }
  return c;
}

function sign(east) {
  const c = makeCanvas(18, 22),
    g = c.getContext('2d');
  g.fillStyle = '#4c4d38';
  g.fillRect(8, 4, 4, 17);
  g.fillStyle = '#aa8252';
  g.fillRect(8, 5, 2, 15);
  g.fillStyle = '#514632';
  g.fillRect(1, 3, 14, 9);
  g.fillRect(15, 5, 2, 5);
  g.fillStyle = east ? '#b55947' : '#be8d54';
  g.fillRect(1, 3, 13, 7);
  g.fillRect(14, 5, 2, 3);
  g.fillStyle = '#e9bd78';
  g.fillRect(2, 3, 11, 1);
  g.fillStyle = '#705536';
  g.fillRect(3, 6, 5, 1);
  g.fillRect(4, 8, 7, 1);
  return c;
}

function riverAt(y, east) {
  return east
    ? 671 + 38 * Math.sin(y / 107 + 0.3) - 14 * Math.sin(y / 48)
    : 645 + 40 * Math.sin(y / 103 - 0.6) + 19 * Math.sin(y / 61 + 0.7);
}
function riverRadius(y, east) {
  return (east ? 25 : 27) + 5 * Math.sin(y / 71 + 0.8) + 2 * Math.cos(y / 37);
}

export class WorldMap {
  constructor(east, art) {
    this.east = Boolean(east);
    this.width = WIDTH;
    this.height = HEIGHT;
    this.spawn = this.east ? { x: 454, y: 330 } : { x: 464, y: 328 };
    this.props = [];
    this.obstacles = [];
    this.glints = [];
    this.background = makeCanvas(WIDTH, HEIGHT);
    this.mask = new Uint8Array(WIDTH * HEIGHT);
    this.random = randomSource(this.east ? 710391 : 128416);
    this.seed = this.east ? 7145 : 13715;
    this.bridgeY = this.east ? 352 : 366;
    this.bridgeX = Math.round(riverAt(this.bridgeY, this.east));
    this.terrain(art);
    this.placeVillage(art);
    this.createMinimap();
    const sites = this.east
      ? [
          ['slime', 521, 359],
          ['wolf', 372, 365],
          ['boar', 548, 408],
          ['wolf', 302, 448],
          ['slime', 526, 281],
          ['boar', 781, 345],
          ['wolf', 835, 489],
          ['slime', 222, 241],
          ['boar', 422, 515],
        ]
      : [
          ['slime', 521, 351],
          ['wolf', 364, 361],
          ['boar', 552, 401],
          ['slime', 512, 285],
          ['wolf', 326, 452],
          ['boar', 759, 374],
          ['wolf', 859, 485],
          ['slime', 233, 268],
          ['boar', 425, 526],
        ];
    this.monsterSpawns = sites
      .map(([kind, x, y]) => ({ kind, x, y }))
      .filter((p) => !this.blocked(p.x, p.y));
  }

  terrain(art) {
    const east = this.east,
      g = this.background.getContext('2d');
    const noise = field(this.seed);
    const rand = this.random;
    const trails = new Float32Array(WIDTH * HEIGHT).fill(99);
    const by = this.bridgeY,
      bx = this.bridgeX;
    const paths = east
      ? [
          [
            [
              [420, 234],
              [427, 283],
              [453, 328],
              [480, 373],
              [425, 440],
              [385, 526],
              [413, 657],
            ],
            16,
          ],
          [
            [
              [-12, 343],
              [109, 312],
              [221, 324],
              [318, 317],
              [387, 341],
              [453, 328],
              [535, 325],
              [599, 342],
              [bx - 35, by],
              [bx + 39, by],
              [762, 367],
              [858, 327],
              [981, 340],
            ],
            13,
          ],
          [
            [
              [531, 330],
              [533, 287],
              [558, 263],
              [566, 222],
            ],
            8,
          ],
          [
            [
              [265, 322],
              [269, 251],
              [310, 208],
              [286, 111],
              [326, -12],
            ],
            8,
          ],
          [
            [
              [754, 368],
              [798, 433],
              [782, 504],
              [828, 653],
            ],
            12,
          ],
        ]
      : [
          [
            [
              [438, 231],
              [442, 279],
              [457, 324],
              [478, 371],
              [450, 423],
              [408, 484],
              [421, 561],
              [386, 654],
            ],
            17,
          ],
          [
            [
              [-12, 387],
              [94, 358],
              [187, 323],
              [279, 330],
              [330, 309],
              [394, 311],
              [456, 327],
              [524, 338],
              [578, 357],
              [bx - 35, by],
              [bx + 36, by],
              [750, 367],
              [842, 321],
              [980, 329],
            ],
            14,
          ],
          [
            [
              [529, 338],
              [545, 306],
              [565, 283],
              [568, 244],
            ],
            8,
          ],
          [
            [
              [185, 325],
              [199, 252],
              [254, 204],
              [289, 118],
              [265, -10],
            ],
            9,
          ],
          [
            [
              [753, 369],
              [779, 426],
              [774, 485],
              [823, 559],
              [823, 652],
            ],
            13,
          ],
        ];
    paths.forEach(([p, w]) => paintTrail(trails, p, w));

    // Indexed palettes keep ground texture readable beside the more detailed sprites.
    const grass = (
      east
        ? [0x64835b, 0x708e62, 0x7a9968, 0x83a06c, 0x8ca974, 0x92ad78]
        : [0x708c51, 0x7a9656, 0x85a05c, 0x8da761, 0x96ad68, 0x9db46e]
    ).map(rgb);
    const trail = (
      east ? [0xb69972, 0xc3a581, 0xcfb28a, 0xd7bc95] : [0xb79b6f, 0xc8ac7f, 0xd5bb8c, 0xddc496]
    ).map(rgb);
    const rim = (east ? [0x505f4e, 0x75846a, 0xa1ac7f] : [0x586447, 0x859060, 0xb3b17c]).map(rgb);
    const water = (
      east
        ? [0x3e767a, 0x478488, 0x548f8b, 0x64a296, 0x83b4a1]
        : [0x407988, 0x488995, 0x55969d, 0x65a5a5, 0x8bbcb2]
    ).map(rgb);
    const im = g.createImageData(WIDTH, HEIGHT);
    const banks = Array.from({ length: HEIGHT }, (_, y) => [riverAt(y, east), riverRadius(y, east)]);
    // Tile motifs supply the fine-scale ground variation while broad noise patches break repetition.
    const tiles = Array.from({ length: 5 }, (_, i) => {
      const c = art.tile(east, i);
      return {
        px: c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
        w: c.width,
        h: c.height,
      };
    });
    const tileChoices = Uint8Array.from(
      { length: Math.ceil(WIDTH / 24) * Math.ceil(HEIGHT / 24) },
      () => Math.floor(rand() * tiles.length),
    );
    for (let y = 0, k = 0; y < HEIGHT; y++) {
      const [cx, r] = banks[y];
      for (let x = 0; x < WIDTH; x++, k++) {
        const wide = noise(x, y, 62),
          grain = noise(x, y, 9),
          rough = (grain - 0.5) * 4 + (noise(x, y, 3) - 0.5) * 1.4;
        const river = Math.abs(x - cx) - r + rough;
        const road = trails[k] + rough + (wide - 0.5) * 9;
        let c, type;
        if (river < 0) {
          const b = river + (noise(x * 0.46, y, 7) - 0.5) * 13;
          c = water[b > -2 ? 4 : b > -7 ? 3 : b > -13 ? 2 : wide > 0.46 ? 1 : 0];
          type = 2;
        } else if (river < 3.5) {
          c = rim[river < 1.1 ? 0 : river < 2.1 ? 1 : 2];
          type = 3;
        } else if (road < 1) {
          const shade = wide * 0.49 + grain * 0.4 + rand() * 0.11;
          c = trail[road > -1.3 ? 0 : shade < 0.39 ? 1 : shade < 0.66 ? 2 : 3];
          type = 1;
        } else {
          const tile = tiles[tileChoices[((y / 24) | 0) * 40 + ((x / 24) | 0)]];
          const green = tile.px[4 * ((y % tile.h) * tile.w + (x % tile.w)) + 1] / 255;
          const value = wide * 0.61 + noise(x, y, 22) * 0.22 + grain * 0.09 + green * 0.08;
          c = grass[clamp(Math.floor((value - 0.15) * 8), 0, 5)];
          type = 0;
        }
        const i = k * 4;
        im.data[i] = c[0];
        im.data[i + 1] = c[1];
        im.data[i + 2] = c[2];
        im.data[i + 3] = 255;
        this.mask[k] = type;
      }
    }
    g.putImageData(im, 0, 0);
    this.groundDetail(g, banks);
    this.fieldPlots(g);
    if (east) this.cliffs(g);
    this.paving(g);
    this.bridge(g);
  }

  groundDetail(g, banks) {
    const rand = this.random,
      east = this.east;
    const low = east ? '#6a8a61' : '#799552',
      mid = east ? '#91aa71' : '#a3b86d',
      light = east ? '#a9ba80' : '#bec580';
    for (let n = 0; n < 10050; n++) {
      const x = Math.floor(rand() * WIDTH),
        y = Math.floor(rand() * HEIGHT),
        type = this.mask[y * WIDTH + x];
      if (type === 0) {
        if (rand() < 0.58) continue;
        g.fillStyle = rand() < 0.55 ? low : mid;
        const h = rand() < 0.2 ? 3 : 2;
        g.fillRect(x, y, 3, 1);
        g.fillRect(x + 1, y - h + 1, 1, h);
        if (rand() < 0.3) {
          g.fillStyle = light;
          g.fillRect(x + 3, y - 1, 1, 1);
        }
      } else if (type === 1) {
        g.fillStyle = rand() < 0.62 ? '#bfaa80' : '#e4cda2';
        g.fillRect(x, y, rand() < 0.4 ? 3 : 1, 1);
      }
    }
    for (let i = 0; i < 420; i++) {
      const y = Math.floor(rand() * HEIGHT),
        [cx, r] = banks[y];
      const x = Math.round(cx + (rand() - 0.5) * (2 * r - 5)),
        len = 2 + Math.floor(rand() * 8);
      g.fillStyle = rand() < 0.45 ? '#80b4b0' : '#5a9ba4';
      g.fillRect(x, y, len, 1);
      if (rand() < 0.2) {
        g.fillStyle = '#9ec8be';
        g.fillRect(x + 3, y - 1, 3, 1);
      }
      if (i % 5 === 0) this.glints.push({ x, y, phase: rand() * 6.28 });
    }
    for (let i = 0; i < 170; i++) {
      const y = Math.floor(rand() * HEIGHT),
        [cx, r] = banks[y],
        x = Math.round(cx + (rand() < 0.5 ? -1 : 1) * (r + 2 + rand() * 4));
      if (Math.abs(y - this.bridgeY) < 19) continue;
      g.fillStyle = '#657d55';
      g.fillRect(x, y - 3, 1, 4);
      g.fillRect(x + 2, y - 5, 1, 5);
      g.fillStyle = '#a7ae73';
      g.fillRect(x + 1, y - 3, 1, 3);
      if (i % 5 === 0) {
        g.fillStyle = '#826947';
        g.fillRect(x + 2, y - 7, 2, 3);
      }
    }
    // Flat stones in the river have shaded southern faces and a bright foam lip.
    for (let i = 0; i < 32; i++) {
      const y = Math.floor(rand() * HEIGHT),
        [cx, r] = banks[y],
        x = Math.round(cx + (rand() - 0.5) * 2 * (r - 5));
      if (Math.abs(y - this.bridgeY) < 20) continue;
      const w = 3 + Math.floor(rand() * 5);
      g.fillStyle = '#417782';
      g.fillRect(x - 2, y + 1, w + 4, 2);
      g.fillStyle = '#5d766e';
      g.fillRect(x - 1, y - 1, w + 2, 3);
      g.fillStyle = '#93a196';
      g.fillRect(x, y - 2, w, 2);
      g.fillStyle = '#b6bba9';
      g.fillRect(x + 1, y - 2, Math.ceil(w / 2), 1);
      g.fillStyle = '#a5c9c0';
      g.fillRect(x + w, y + 1, 3, 1);
    }
  }

  fieldPlots(g) {
    const rand = this.random;
    const plots = this.east
      ? [
          [125, 170, 52, 31],
          [175, 182, 44, 26],
          [841, 254, 60, 36],
        ]
      : [
          [148, 215, 59, 36],
          [87, 223, 51, 30],
          [846, 245, 62, 32],
        ];
    for (const [x, y, w, h] of plots) {
      g.fillStyle = this.east ? '#727653' : '#89774d';
      g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle = this.east ? '#71968a' : '#9c8150';
      g.fillRect(x, y, w, h);
      for (let row = 3; row < h - 2; row += 5) {
        g.fillStyle = this.east ? '#97ac85' : '#b29b5d';
        g.fillRect(x + 1, y + row, w - 2, 1);
        for (let col = 2; col < w - 2; col += 4) {
          const dy = Math.floor(rand() * 2);
          g.fillStyle = this.east ? '#68844e' : '#a99654';
          g.fillRect(x + col, y + row - 2 + dy, 3, 3);
          g.fillStyle = this.east ? '#aec37d' : '#dbc577';
          g.fillRect(x + col + 1, y + row - 3 + dy, 1, 3);
        }
      }
    }
  }

  cliffs(g) {
    const rand = this.random;
    const stone = ['#566867', '#617573', '#748681', '#8e9b8e'];
    const ledges = [
      [78, 379, 120, 25],
      [132, 422, 134, 29],
      [52, 463, 102, 32],
      [890, 102, 124, 26],
      [838, 124, 96, 22],
      [895, 541, 115, 33],
      [921, 579, 120, 29],
    ];
    for (const [cx, cy, w, h] of ledges) {
      for (let i = 0; i < w; i++) {
        const x = Math.round(cx - w / 2 + i);
        if (x < 0 || x >= WIDTH) continue;
        const arc = Math.sin((Math.PI * i) / w),
          jag = Math.floor(i / 8) % 3;
        const foot = cy + Math.floor(arc * 6) + jag;
        const rise = Math.floor(h * arc) + Math.floor(Math.sin(i / 8) * 2);
        if (rise < 3) continue;
        const top = foot - rise;
        g.fillStyle = '#647a60';
        g.fillRect(x, foot, 1, 3);
        g.fillStyle = stone[(Math.floor(i / 7) + Math.floor(i / 19)) % 3];
        g.fillRect(x, top, 1, rise);
        g.fillStyle = '#8d9d8c';
        g.fillRect(x, top + 1, 1, Math.min(3, rise));
        g.fillStyle = '#b2b89b';
        g.fillRect(x, top, 1, 1);
        g.fillStyle = '#8a9f74';
        g.fillRect(x, top - 2, 1, 2);
        if (rise > 12) {
          const shelf = top + Math.floor(rise * 0.57) + (Math.floor(i / 11) % 2);
          g.fillStyle = '#687c76';
          g.fillRect(x, shelf, 1, 2);
          if (i % 15 < 8) {
            g.fillStyle = '#9aa698';
            g.fillRect(x, shelf + 2, 1, 1);
          }
        }
        if (rand() < 0.07) {
          g.fillStyle = '#91a16e';
          g.fillRect(x, top - 3, 1, 5);
        }
        for (let y = top - 1; y <= foot; y++) this.mask[y * WIDTH + x] = 4;
      }
    }
  }

  paving(g) {
    const rand = this.random;
    const cx = this.east ? 422 : 439,
      cy = this.east ? 258 : 262;
    for (let row = 0; row < 14; row++) {
      const w = 18 + row * 0.8,
        xShift = Math.floor(row * row * 0.06);
      for (let col = -4; col <= 4; col++) {
        const x = Math.round(cx + col * 9 + (row % 2) * 5 + xShift),
          y = cy + row * 3;
        if (Math.abs(x - cx - xShift) > w || rand() < 0.05 + row * 0.025) continue;
        g.fillStyle = this.east ? '#9e9f88' : '#a6a38b';
        g.fillRect(x, y, 8, 3);
        g.fillStyle = this.east ? '#c1c1a8' : '#c7c3a9';
        g.fillRect(x + 1, y, 6, 1);
        g.fillStyle = this.east ? '#b4b39b' : '#bab69d';
        g.fillRect(x, y + 1, 7, 1);
      }
    }
  }

  bridge(g) {
    const x = this.bridgeX,
      y = this.bridgeY,
      east = this.east;
    const length = Math.ceil(riverRadius(y, east)) + 17;
    this.bridgeBounds = { left: x - length, right: x + length, top: y - 10, bottom: y + 10 };
    g.fillStyle = '#466e69';
    g.fillRect(x - length + 2, y - 5, length * 2, 24);
    g.fillStyle = '#534d40';
    g.fillRect(x - length, y - 12, length * 2 + 1, 25);
    for (let i = -length + 1; i < length; i += 4) {
      const yy = y - 11,
        w = Math.min(4, length - i);
      g.fillStyle = ['#b48a59', '#c19766', '#ae8557', '#bf9160'][((i + length) % 7) % 4];
      g.fillRect(x + i, yy, w - 1, 23);
      g.fillStyle = '#d5ae79';
      g.fillRect(x + i, yy, 1, 21);
      g.fillStyle = '#a17a53';
      g.fillRect(x + i + 1, yy + 3 + ((i + length) % 13), 1, 5);
      g.fillStyle = '#655844';
      g.fillRect(x + i + 1, yy + 1, 1, 1);
      g.fillRect(x + i + 1, yy + 20, 1, 1);
    }
    const rail = (groundY) => {
      const railCanvas = makeCanvas(2 * length + 6, 11),
        r = railCanvas.getContext('2d');
      r.fillStyle = east ? '#724c39' : '#70563e';
      r.fillRect(1, 3, 2 * length + 3, 3);
      r.fillStyle = east ? '#b5724c' : '#c09968';
      r.fillRect(1, 3, 2 * length + 3, 1);
      const posts = [
        2,
        Math.round(length * 0.5) + 1,
        length,
        Math.round(length * 1.5),
        2 * length + 1,
      ];
      for (const p of posts) {
        r.fillStyle = '#554637';
        r.fillRect(p, 1, 4, 9);
        r.fillStyle = east ? '#a16546' : '#aa835a';
        r.fillRect(p, 1, 3, 8);
        r.fillStyle = '#d3ad74';
        r.fillRect(p, 0, 3, 2);
      }
      this.props.push({ kind: 'rail', x: x + 1, y: groundY, image: railCanvas });
    };
    rail(y - 9);
    rail(y + 12);
  }

  placeVillage(art) {
    const east = this.east,
      rand = this.random;
    const prop = (kind, x, y, variant = 0, hit = true) => {
      const image = art.prop(kind, east, variant);
      this.props.push({ kind, x, y, image });
      if (!hit) return;
      if (kind === 'gate') {
        for (const sign of [-1, 1])
          this.obstacles.push({
            x: x + sign * image.width * 0.35,
            y: y - 9,
            rx: image.width * 0.12,
            ry: 10,
          });
      } else if (kind === 'house') {
        this.obstacles.push({ x, y: y - 13, rx: image.width * 0.41, ry: 13 });
      } else if (kind === 'tree') {
        this.obstacles.push({ x, y: y - 4, rx: east ? 6 : 7, ry: 5 });
      } else if (kind === 'rock') {
        this.obstacles.push({ x, y: y - 3, rx: 8, ry: 4 });
      }
    };
    const decoration = (kind, x, y, image, solid) => {
      this.props.push({ kind, x, y, image });
      if (solid) this.obstacles.push({ x, y: y - 3, rx: image.width / 2, ry: 2 });
    };
    const gateX = east ? 422 : 439,
      gateY = east ? 263 : 267;
    prop('gate', gateX, gateY);
    if (!east) {
      for (const [x, y] of [
        [102, 446],
        [134, 463],
        [871, 149],
        [891, 162],
      ]) {
        prop('ruin', x, y, Math.floor(rand() * 3));
        this.obstacles.push({ x, y: y - 4, rx: 9, ry: 4 });
      }
    }
    for (const [x, y, v] of east
      ? [
          [310, 284, 0],
          [562, 249, 1],
          [213, 233, 2],
          [768, 245, 1],
          [372, 156, 0],
          [482, 142, 2],
          [839, 453, 0],
        ]
      : [
          [312, 282, 0],
          [565, 247, 1],
          [215, 227, 2],
          [741, 261, 1],
          [373, 158, 1],
          [489, 149, 0],
          [838, 450, 2],
        ])
      prop('house', x, y, v);
    decoration('fence', gateX - 93, gateY - 5, fence(51, east), true);
    decoration('fence', gateX + 87, gateY - 5, fence(35, east), true);
    decoration('sign', gateX + 26, gateY + 33, sign(east), false);
    decoration('fence', 212, 299, fence(51, east), true);
    decoration('fence', 815, 283, fence(51, east), true);
    const trees = [
      [197, 250],
      [257, 258],
      [252, 294],
      [177, 318],
      [175, 375],
      [235, 370],
      [265, 397],
      [232, 416],
      [248, 436],
      [274, 205],
      [310, 186],
      [333, 210],
      [547, 180],
      [591, 205],
      [598, 227],
      [599, 278],
      [147, 461],
      [189, 467],
      [253, 496],
      [290, 482],
      [311, 508],
      [361, 505],
      [483, 495],
      [480, 472],
      [516, 461],
      [567, 471],
      [590, 449],
      [558, 504],
      [723, 407],
      [753, 434],
      [722, 466],
      [811, 404],
      [892, 388],
      [731, 202],
      [765, 188],
      [843, 200],
      [804, 171],
      [341, 575],
      [543, 556],
      [115, 115],
    ];
    for (const [x, y] of trees)
      if (this.mask[y * WIDTH + x] === 0) prop('tree', x, y, Math.floor(rand() * 5));
    // Irregular groves shelter the outer map. Maintain usable approaches to each path and bridge.
    for (let i = 0; i < 380; i++) {
      const x = Math.floor(rand() * WIDTH),
        y = Math.floor(rand() * HEIGHT);
      if (x > 146 && x < 885 && y > 114 && y < 523) continue;
      if (
        this.mask[y * WIDTH + x] !== 0 ||
        this.props.some((p) => Math.abs(p.x - x) < 26 && Math.abs(p.y - y) < 20)
      )
        continue;
      prop('tree', x, y, Math.floor(rand() * 6));
    }
    for (const [x, y] of [
      [287, 369],
      [565, 372],
      [504, 432],
      [215, 347],
      [596, 304],
      [707, 391],
      [796, 469],
      [418, 375],
      [543, 315],
      [267, 449],
      [345, 296],
      [382, 283],
      [526, 273],
      [472, 411],
      [302, 413],
      [671, 470],
    ]) {
      if (this.mask[y * WIDTH + x] !== 0) continue;
      prop('flowers', x, y, Math.floor(rand() * 8), false);
      if (rand() < 0.7) prop('flowers', x + 10, y + 5, Math.floor(rand() * 8), false);
    }
    for (let i = 0; i < 275; i++) {
      const x = 12 + Math.floor(rand() * (WIDTH - 24)),
        y = 18 + Math.floor(rand() * (HEIGHT - 36));
      if (this.mask[y * WIDTH + x] !== 0 || Math.hypot(x - this.spawn.x, y - this.spawn.y) < 31)
        continue;
      const n = rand(),
        kind = n < 0.33 ? 'bush' : n < 0.47 ? 'rock' : 'flowers';
      if (this.props.some((p) => Math.abs(p.x - x) < 11 && Math.abs(p.y - y) < 6)) continue;
      prop(kind, x, y, Math.floor(rand() * 5), kind === 'rock');
    }
  }

  blocked(x, y) {
    if (x < 8 || x >= WIDTH - 8 || y < 7 || y >= HEIGHT - 5) return true;
    const b = this.bridgeBounds;
    if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return false;
    const material = this.mask[(y | 0) * WIDTH + (x | 0)];
    if (material === 2 || material === 3 || material === 4) return true;
    return this.obstacles.some((o) => Math.abs(o.x - x) <= o.rx && Math.abs(o.y - y) <= o.ry);
  }

  drawWater(ctx, time, left = 0, top = 0, right = WIDTH, bottom = HEIGHT) {
    ctx.fillStyle = '#c4dbcb';
    for (const p of this.glints) {
      if (p.x < left || p.y < top || p.x > right || p.y > bottom || Math.abs(p.y - this.bridgeY) < 16)
        continue;
      const phase = Math.sin(time * 1.7 + p.phase);
      if (phase > 0.64) {
        ctx.fillRect(p.x, p.y, phase > 0.92 ? 4 : 2, 1);
        if (phase > 0.98) ctx.fillRect(p.x + 1, p.y - 1, 1, 3);
      }
    }
  }

  createMinimap() {
    const c = makeCanvas(240, 160),
      g = c.getContext('2d'),
      data = g.createImageData(c.width, c.height);
    const grass = this.east ? [100, 127, 86] : [112, 139, 82];
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) {
        const idx = (y * c.width + x) * 4,
          type = this.mask[y * 4 * WIDTH + x * 4];
        const col =
          type === 1
            ? [205, 187, 144]
            : type === 2
              ? [83, 142, 153]
              : type === 3
                ? [144, 166, 131]
                : type === 4
                  ? [136, 151, 139]
                  : grass;
        data.data[idx] = col[0];
        data.data[idx + 1] = col[1];
        data.data[idx + 2] = col[2];
        data.data[idx + 3] = 255;
      }
    g.putImageData(data, 0, 0);
    for (const p of this.props) {
      const x = Math.floor(p.x / 4),
        y = Math.floor(p.y / 4);
      if (p.kind === 'tree') {
        g.fillStyle = this.east ? '#50765d' : '#577747';
        g.fillRect(x - 2, y - 3, 4, 3);
        g.fillRect(x - 1, y - 4, 2, 5);
      } else if (p.kind === 'house' || p.kind === 'gate') {
        const w = p.kind === 'gate' ? 13 : 8;
        g.fillStyle = '#695e4f';
        g.fillRect((x - w / 2) | 0, y - 5, w, 5);
        g.fillStyle = p.kind === 'gate' ? '#b9b5a0' : this.east ? '#798d84' : '#b98768';
        g.fillRect((x - w / 2) | 0, y - 6, w, 4);
      }
    }
    const b = this.bridgeBounds;
    g.fillStyle = '#c59b6e';
    g.fillRect(b.left / 4, b.top / 4, (b.right - b.left) / 4, (b.bottom - b.top) / 4);
    this.mini = c;
  }

  drawMinimap(ctx, x, y, others = []) {
    const w = ctx.canvas.width,
      h = ctx.canvas.height;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.mini, 0, 0, w, h);
    ctx.fillStyle = '#e2d59e';
    for (const p of others) {
      if (Number.isFinite(p.x) && Number.isFinite(p.y))
        ctx.fillRect((p.x * w) / WIDTH - 1, (p.y * h) / HEIGHT - 1, 3, 3);
    }
    const px = Math.round((x * w) / WIDTH),
      py = Math.round((y * h) / HEIGHT),
      s = Math.max(2, Math.round(Math.min(w, h) / 31));
    ctx.fillStyle = '#324940';
    ctx.fillRect(px - s - 1, py - s - 1, s * 2 + 3, s * 2 + 3);
    ctx.fillStyle = '#f5d77f';
    ctx.fillRect(px - s, py - s, s * 2 + 1, s * 2 + 1);
    ctx.fillStyle = '#fffbe0';
    ctx.fillRect(px - 1, py - 1, 3, 3);
    ctx.restore();
  }
}
