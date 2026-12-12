// An orthographic, palette-based rasterizer. The finished sprites are drawn 1:1
// to the game canvas, so even a rotating tooth stays on the same pixel grid.
export const TAU = Math.PI * 2;
export const IRON = 0, GOLD = 16, COPPER = 32, FIRE = 48, BLUE = 64, RED = 80, VIOLET = 96, JADE = 112;

const ramps = [
  '090a14 10101c 171724 202030 2b2c40 36394e 454b62 555f78 68748c 818ca5 96a4b9 aebfd0 c6dae4 dff1f0 fbf7e8 ffffff',
  '100c18 201321 321b23 482129 612a24 7e3824 9a4a25 b7682d d78a3e ecac4a ffc559 ffdc7b ffec9d fff2c0 fff7e2 ffffff',
  '0f0c18 1d1220 2c1923 3e222d 502a30 693836 8c4c3e a95e40 c87749 e48b4b ffa263 ffb66d ffd495 ffeac3 fff7d7 ffffff',
  '110e1c 20111e 371322 5c1a24 892128 b22a21 c9371a e34119 fe551a ff731b ff9420 ffb733 ffd44a ffea84 fffac3 fffff1',
  '0a0c19 0e1326 102137 102949 163861 1a497a 2164a2 2d7cbe 3993db 46aff2 62cbff 7fddff a2efff c2faff e8fbff ffffff',
  '100916 230e1d 381327 541629 761831 95202f ba2835 d63741 ef4643 f96255 ff8764 ffa57b ffc199 ffdfb9 fff7e2 ffffff',
  '100b1a 1e1029 2e1747 401d64 54267c 66349d 7a3ebc 924ed3 a45be8 ba70fa d48fff e2acff eacaff ffdfff fff3fa ffffff',
  '091214 0e1f22 123133 154545 1a5e5a 1f7a6f 269a82 32ba92 4ed9a4 75f0b8 a0f9cb c5fce0 e2fff0 f5fff9 ffffff ffffff',
].map(row => row.split(' ').map(hex => {
  const n = parseInt(hex, 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 65280) | (n >> 16)) >>> 0;
}));

const palette = new Uint32Array(16 * 128);
for (let l = 0; l < 16; l++) {
  ramps.forEach((ramp, m) => {
    for (let j = 0; j < 16; j++) {
      const level = m * 16 === FIRE ? j : Math.min(15, Math.max(0, j + l - 8));
      palette[l * 128 + m * 16 + j] = ramp[level];
    }
  });
}

export class Texture {
  data: Uint8Array;
  constructor(public w: number, public h: number, color: number) {
    this.data = new Uint8Array(w * h).fill(color);
  }

  rect(x: number, y: number, w: number, h: number, color: number) {
    const left = Math.max(0, x), right = Math.min(x + w, this.w);
    if (left >= right) return this;
    for (let j = Math.max(0, y); j < Math.min(y + h, this.h); j++) {
      this.data.fill(color, j * this.w + left, j * this.w + right);
    }
    return this;
  }

  frame(x: number, y: number, w: number, h: number, light: number, dark = light) {
    return this.rect(x, y, w, 1, light).rect(x, y, 1, h, light)
      .rect(x, y + h - 1, w, 1, dark).rect(x + w - 1, y, 1, h, dark);
  }
}

type Paint = Texture | number;
type Point = [x: number, y: number, z: number];
type Quad = {
  p: [Point, Point, Point, Point]; texture: Texture; u: number; endU: number;
  nx: number; ny: number; flat: boolean; light: number;
};
const plain = Array.from({ length: 128 }, (_, i) => new Texture(1, 1, i));
const surface = (color: Paint) => typeof color === 'number' ? plain[color] : color;

function point(a: number, r: number, w: number, z: number): Point {
  return [r * Math.cos(a) - w * Math.sin(a), r * Math.sin(a) + w * Math.cos(a), z];
}

export class Model {
  faces: Quad[] = [];

  private quad(p: Quad['p'], tex: Paint, angle: number, flat: boolean, light: number, start = 0, end = 1) {
    const texture = surface(tex);
    this.faces.push({ p, texture, u: start * texture.w, endU: end * texture.w,
      nx: Math.cos(angle), ny: Math.sin(angle), flat, light });
  }

  // Build curved metal bands in short segments, with continuous texture coordinates.
  band(angle: number, span: number, inner: number, outer: number, z: number, tex: Paint, light = 0, steps = 4) {
    for (let i = 0; i < steps; i++) {
      const a = angle + span * (0.5 - i / steps), b = a - span / steps;
      this.quad([point(a, inner, 0, z), point(b, inner, 0, z), point(b, outer, 0, z), point(a, outer, 0, z)],
        tex, (a + b) / 2, true, light, i / steps, (i + 1) / steps);
    }
  }

  wall(angle: number, span: number, r: number, z: number, h: number, tex: Paint, light = 0, steps = 4, inside = false) {
    for (let i = 0; i < steps; i++) {
      const a = angle + span * (0.5 - i / steps), b = a - span / steps;
      this.quad([point(a, r, 0, z), point(b, r, 0, z), point(b, r, 0, z - h), point(a, r, 0, z - h)],
        tex, (a + b) / 2 + (inside ? Math.PI : 0), false, light, i / steps, (i + 1) / steps);
    }
  }

  drum(r: number, z: number, h: number, top: Paint, side: Paint, steps = 36, light = 0) {
    this.wall(0, TAU, r, z, h, side, light, steps);
    this.band(0, TAU, 0, r, z, top, light, steps);
  }

  block(a: number, r: number, out: number, z: number, h: number, width: number, top: Paint,
    front: Paint, side: Paint, endWidth = width, light = 0) {
    const l = width / 2, e = endWidth / 2;
    const lt = point(a, r, l, z), rt = point(a, r, -l, z);
    const lb = point(a, out, e, z), rb = point(a, out, -e, z);
    const la = point(a, r, l, z - h), ra = point(a, r, -l, z - h);
    const lf = point(a, out, e, z - h), rf = point(a, out, -e, z - h);
    this.quad([lt, rt, rb, lb], top, a, true, light);
    this.quad([lb, rb, rf, lf], front, a, false, light);
    this.quad([rt, lt, la, ra], side, a + Math.PI, false, light - 1);
    this.quad([lt, lb, lf, la], side, a + Math.PI / 2, false, light);
    this.quad([rb, rt, ra, rf], side, a - Math.PI / 2, false, light);
  }
}

const edge = 0xff160e0b;
const infinity = -10000;

export class PixelSurface {
  canvas = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D;
  private image: ImageData;
  private pixels: Uint32Array;
  private depth: Float32Array;
  private lightMap?: { ctx: CanvasRenderingContext2D; image: ImageData; linear: Float32Array; blurred: Float32Array };

  constructor(public w: number, public h: number, public cx: number, public cy: number) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d')!;
    this.image = this.ctx.createImageData(w, h);
    this.pixels = new Uint32Array(this.image.data.buffer);
    this.depth = new Float32Array(w * h);
    this.clear();
  }

  clear() {
    this.depth.fill(infinity);
    this.pixels.fill(0);
  }

  snapshot() {
    const pixels = this.pixels.slice(), depth = this.depth.slice();
    return () => {
      this.pixels.set(pixels);
      this.depth.set(depth);
    };
  }

  // Emissive metal is extracted after occlusion. A low-resolution separable
  // blur lets the orange light move with the furnace vents between the teeth.
  bloom() {
    const w = Math.ceil(this.w / 4), h = Math.ceil(this.h / 4);
    if (!this.lightMap) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      this.lightMap = { ctx, image: ctx.createImageData(w, h), linear: new Float32Array(w * h), blurred: new Float32Array(w * h) };
    }
    const { ctx, image, linear, blurred } = this.lightMap;
    linear.fill(0);
    blurred.fill(0);
    image.data.fill(0);
    for (let i = 0; i < this.pixels.length; i++) {
      const rgb = this.pixels[i];
      if ((rgb & 255) < 227 || ((rgb >> 16) & 255) > 72) continue;
      linear[(i % this.w >> 2) + (i / this.w >> 2) * w] += 1;
    }
    for (let y = 0; y < h; y++) {
      for (let i = y * w + 3; i < (y + 1) * w - 3; i++) {
        blurred[i] = (linear[i - 3] + linear[i + 3] + 2 * (linear[i - 2] + linear[i + 2])
          + 3 * (linear[i - 1] + linear[i + 1]) + 4 * linear[i]) / 16;
      }
    }
    for (let i = 3 * w; i < linear.length - 3 * w; i++) {
      const light = blurred[i - 3 * w] + blurred[i + 3 * w] + 2 * (blurred[i - 2 * w] + blurred[i + 2 * w])
        + 3 * (blurred[i - w] + blurred[i + w]) + 4 * blurred[i];
      const p = i * 4;
      image.data[p] = 255; image.data[p + 1] = 68; image.data[p + 2] = 4;
      image.data[p + 3] = Math.min(220, light * 1.45);
    }
    ctx.putImageData(image, 0, 0);
    return ctx.canvas;
  }

  draw(model: Model, angle: number, lift = 0) {
    const c = Math.cos(angle), s = Math.sin(angle), x = this.cx, y = this.cy - lift;
    const vx = new Float64Array(4), vy = new Float64Array(4);
    for (const f of model.faces) {
      const nx = f.nx * c - f.ny * s, ny = f.nx * s + f.ny * c;
      if (!f.flat && ny < -0.025) continue;
      let minX = this.w, maxX = 0, minY = this.h, maxY = 0;
      for (let i = 0; i < 4; i++) {
        const p = f.p[i];
        const px = x + p[0] * c - p[1] * s;
        const py = y + (p[1] * c + p[0] * s) * 0.5 - p[2];
        vx[i] = px; vy[i] = py;
        minX = Math.min(minX, px); maxX = Math.max(maxX, px);
        minY = Math.min(minY, py); maxY = Math.max(maxY, py);
      }
      if (minX >= this.w || maxX < 0 || minY >= this.h || maxY < 0) continue;
      const shine = Math.max(0, 1 - Math.abs(nx + 0.53) * 5) * 1.7;
      const directional = f.flat ? (ny < 0 ? -1.6 + ny : 0.3) - nx * 1.3 : -nx * 1.85 + ny * 0.6;
      const tint = 128 * Math.min(15, Math.max(0, Math.round(8 + f.light + directional + shine)));
      this.triangle(vx, vy, 0, f, tint, lift);
      this.triangle(vx, vy, 2, f, tint, lift);
    }
  }

  // In this projection, greater height means nearer the viewer for any
  // two fragments at the same screen coordinate. No sorting between wheels.
  private triangle(x: Float64Array, y: Float64Array, a: number, face: Quad, tint: number, lift: number) {
    const b = a + 1, c = 3 - a;
    const l = Math.max(0, Math.ceil(Math.min(x[a], x[b], x[c]))), r = Math.min(this.w - 1, Math.max(x[a], x[b], x[c]));
    const t = Math.max(0, Math.ceil(Math.min(y[a], y[b], y[c]))), bottom = Math.min(this.h - 1, Math.max(y[a], y[b], y[c]));
    const ax = x[b] - x[a], ay = y[b] - y[a], bx = x[c] - x[a], by = y[c] - y[a];
    const det = ax * by - bx * ay;
    if (Math.abs(det) < 0.0001) return;
    const dx = by / det, dy = -bx / det, ex = -ay / det, ey = ax / det;
    const z = face.p[a][2] + lift, dz = face.p[c][2] - face.p[a][2];
    const tex = face.texture, w = tex.w, h = tex.h;
    const u = a ? face.endU : face.u, du = a ? face.u - u : face.endU - u;
    const v = a ? h : 0, dv = a ? -h : h;
    const depth = this.depth, pixels = this.pixels;
    for (let j = t; j <= bottom; j++) {
      let d = (l - x[a]) * dx + (j - y[a]) * dy;
      let e = (l - x[a]) * ex + (j - y[a]) * ey;
      for (let i = l, k = j * this.w + l; i <= r; i++, k++, d += dx, e += ex) {
        if (d < -0.0001 || e < -0.0001 || d + e > 1.0001) continue;
        const height = z + e * dz;
        if (depth[k] > height) continue;
        const tx = Math.min(w - 1, (u + du * d) | 0), ty = Math.min(h - 1, (v + dv * e) | 0);
        depth[k] = height;
        pixels[k] = palette[tint + tex.data[tx + ty * w]];
      }
    }
  }

  finish(outline = true) {
    if (outline) {
      const z = this.depth, p = this.pixels, w = this.w;
      for (let y = 1; y < this.h - 1; y++) {
        for (let i = y * w + 1; i < (y + 1) * w - 1; i++) {
          if (z[i] === infinity && (z[i - 1] > infinity || z[i + 1] > infinity || z[i + w] > infinity || z[i - w] > infinity)) p[i] = edge;
        }
      }
    }
    this.ctx.putImageData(this.image, 0, 0);
    return this.canvas;
  }
}