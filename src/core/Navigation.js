// A small static navigation grid is shared by click movement, hunting and monster pursuit.
export class Navigation {
  constructor(map) {
    this.map = map;
    this.step = 8;
    this.cols = Math.floor(map.width / 8);
    this.rows = Math.floor(map.height / 8);
    this.open = new Uint8Array(this.cols * this.rows);
    for (let i = 0; i < this.open.length; i++) {
      const p = this.point(i);
      this.open[i] = !map.blocked(p.x, p.y);
    }
  }
  point(i) {
    return { x: (i % this.cols) * 8 + 4, y: Math.floor(i / this.cols) * 8 + 4 };
  }
  clear(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
    for (let i = 1; i <= n; i++)
      if (this.map.blocked(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }
  near(p, from) {
    let best = -1,
      dist = Infinity;
    const col = Math.floor(p.x / 8),
      row = Math.floor(p.y / 8);
    for (let r = Math.max(0, row - 4); r <= Math.min(this.rows - 1, row + 4); r++)
      for (let c = Math.max(0, col - 4); c <= Math.min(this.cols - 1, col + 4); c++) {
        const i = r * this.cols + c;
        if (!this.open[i]) continue;
        const q = this.point(i),
          d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < dist && (!from || this.clear(p, q))) {
          best = i;
          dist = d;
        }
      }
    return best;
  }
  route(a, b) {
    if (this.clear(a, b)) return [b];
    const start = this.near(a, true),
      end = this.near(b, false);
    if (start < 0 || end < 0) return [];
    const parent = new Int32Array(this.open.length).fill(-1),
      queue = new Int32Array(parent.length);
    let tail = 1;
    queue[0] = start;
    parent[start] = start;
    for (let head = 0; head < tail && parent[end] < 0; head++) {
      const id = queue[head],
        r = Math.floor(id / this.cols),
        c = id % this.cols;
      for (const [dc, dr] of [
        [0, 1],
        [-1, 0],
        [1, 0],
        [0, -1],
      ]) {
        const x = c + dc,
          y = r + dr,
          next = y * this.cols + x;
        if (
          x < 0 ||
          x >= this.cols ||
          y < 0 ||
          y >= this.rows ||
          !this.open[next] ||
          parent[next] >= 0
        )
          continue;
        if (!this.clear(this.point(id), this.point(next))) continue;
        parent[next] = id;
        queue[tail++] = next;
      }
    }
    if (parent[end] < 0) return [];
    const path = [];
    for (let i = end; ; i = parent[i]) {
      path.push(this.point(i));
      if (i === start) break;
    }
    path.reverse();
    if (this.clear(path.at(-1), b)) path.push(b);
    const smooth = [];
    let last = a;
    for (let i = 0; i < path.length; i++) {
      if (i > 0 && !this.clear(last, path[i])) {
        last = path[i - 1];
        smooth.push(last);
      }
    }
    smooth.push(path.at(-1));
    return smooth;
  }
}
