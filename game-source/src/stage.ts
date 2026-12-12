import { GearSprites, MOTOR, RECEIVER } from './art/gears';
import { TAU } from './art/pixels';
import { PULLEY_GROOVE_Y, PULLEY_RADIUS, TOOL_CX, TOOL_OFFSET_Y, ToolSprites } from './art/tools';
import { Tower } from './art/tower';
import {
  COIL, DRIVE, EMPTY, GEARBOX, Game, INLET, OILER, PISTON, PULLEY, SELL, SIZE,
  around3x3, diamondRange, isConductive, isGear, isHotTool, isTool, manhattan,
  money, neighbors, previewPulleyTargets, terminal, type BeltLink, type Cue,
} from './game';

const sockets = Array.from({ length: SIZE * SIZE }, (_, i) => {
  const u = i % SIZE, v = Math.floor(i / SIZE);
  return { i, u, v, x: (u - v) * 32, y: (u + v - SIZE + 1) * 16 };
});
const byDepth = [...sockets].sort((a, b) => a.y - b.y);
const colors = ['#ff6823', '#ff9322', '#ffe478', '#fff4bf'];
const cyanColors = ['#2586e4', '#42c9ff', '#9bf0ff', '#f0ffff'];
const jadeColors = ['#1f7a6f', '#32ba92', '#75f0b8', '#d8fff0'];
const amber = '#ffbd41';
const motes = Array.from({ length: 120 }, () => ({
  x: Math.random(), phase: Math.random(), rate: 0.065 + Math.random() * 0.095,
}));
const asset = (src: string) => {
  const image = new Image();
  image.src = `./${src}.png`;
  return image;
};

function flareSprite(r: number, g: number, b: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d')!;
  const f = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, a] of [[0, 1], [0.21, 0.6], [0.5, 0.21], [1, 0]]) {
    f.addColorStop(at, `rgba(${r},${g},${b},${a})`);
  }
  c.fillStyle = f;
  c.fillRect(0, 0, 96, 96);
  return canvas;
}

function vaporSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 38; canvas.height = 28;
  const c = canvas.getContext('2d')!;
  for (const [x, y, radius] of [[10, 17, 8], [21, 12, 11], [30, 17, 7], [17, 20, 7]]) {
    for (let j = -radius + 1; j < radius; j++) {
      const half = Math.floor(Math.sqrt(radius * radius - j * j));
      c.fillStyle = j < -radius * 0.5 ? '#c6cbdd' : j > radius * 0.5 ? '#78768a' : '#9c9eae';
      c.fillRect(x - half, y + j, half * 2, 1);
    }
  }
  return canvas;
}

function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; palette: string[] };
type Payout = { x: number; y: number; age: number; amount: number };

export class Stage {
  private c: CanvasRenderingContext2D;
  private sky = asset('foundry');
  private plate = asset('slate');
  private lift = asset('lift');
  private bolt = asset('sprites/bolt');
  private remove = asset('sprites/remove');
  private coin = asset('sprites/bit');
  private tower = new Tower();
  private gears = new GearSprites();
  private tools = new ToolSprites();
  private vapor = vaporSprite();
  // 0: orange fire, 1: warm amber, 2: dark AO, 3: jade oil, 4: electric cyan, 5: violet plasma
  private glows = [
    flareSprite(255, 55, 6),
    flareSprite(255, 150, 30),
    flareSprite(10, 6, 20),
    flareSprite(48, 224, 150),
    flareSprite(66, 208, 255),
    flareSprite(188, 108, 255),
  ];
  private time = 0;
  private pistonPhase = 0;
  private beltOffset = 0;
  private w = 0;
  private h = 0;
  private cx = 0;
  private cy = 0;
  private scaleY = 1;
  private tall = false;
  private hover = -1;
  private brush: { id: number; last: number; tool: number; startX: number; startY: number } | null = null;
  private sparks: Spark[] = [];
  private payouts: Payout[] = [];
  private impacts = new Map<number, number>();
  private flash = 0;
  private surgeFlash = 0;
  private bonusAge = 2;

  constructor(private canvas: HTMLCanvasElement, private game: Game) {
    this.c = canvas.getContext('2d', { alpha: false })!;
    this.resize();
  }

  resize = () => {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    const ratio = width / height;
    this.tall = ratio < 0.88;
    const designWidth = this.tall ? 540 : Math.min(768, Math.max(704, 704 + (ratio - 1.04) * 108));
    // Cap the backing store so extreme aspect ratios cannot allocate a
    // multi-megapixel canvas (browsers limit canvas dimensions).
    const pixel = Math.max(Math.min(width / designWidth, height / 432), width / 4096, height / 4096);
    this.w = this.canvas.width = Math.round(width / pixel);
    this.h = this.canvas.height = Math.round(height / pixel);
    this.cx = this.tall ? Math.round(this.w * 0.49) : Math.round(this.w / 2 - 105 + Math.max(0, 768 - this.w) / 4);
    const compact = width < 560 && ratio >= 0.73;
    const center = this.tall ? (ratio < 0.73 ? 0.545 : 0.498) : Math.max(0.432, 0.522 - ratio * 0.055);
    this.cy = Math.round(this.h * (compact ? Math.min(0.425, center) : center));
    this.scaleY = this.tall ? (ratio < 0.73 ? 1.22 : 1.05) : 1;
    this.c.imageSmoothingEnabled = false;
    this.hover = -1;
    this.brush = null;
  };

  private hit(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height || !this.w || !this.h) return -1;
    const x = ((e.clientX - rect.left) * this.w / rect.width - this.cx) / 32;
    const y = ((e.clientY - rect.top) * this.h / rect.height - this.cy) / (16 * this.scaleY);
    // A raised hub or tall tool can sit above the tile footprint, especially on touch screens.
    if (!this.brush) {
      for (let k = byDepth.length - 1; k >= 0; k--) {
        const cell = byDepth[k];
        const fixed = terminal(cell.i);
        const id = this.game.cells[cell.i];
        if (!fixed && id === EMPTY) continue;
        const tallPart = fixed || isTool(id);
        const dx = x * 32 - cell.x, dy = y * 16 - cell.y + (tallPart ? 15 : 9);
        const rad = fixed ? 27 : tallPart ? 22 : 21;
        if (dx * dx + dy * dy * 4 <= rad * rad) return cell.i;
      }
    }
    const i = Math.floor((x + y + SIZE) / 2), j = Math.floor((y - x + SIZE) / 2);
    return (i < 0 || j < 0 || i >= SIZE || j >= SIZE) ? -1 : i + j * SIZE;
  }

  down = (e: PointerEvent) => {
    if (this.game.panel || !e.isPrimary || (e.button !== 0 && e.button !== 2)) return;
    const i = this.hover = this.hit(e);
    if (i < 0) return;
    this.canvas.setPointerCapture(e.pointerId);
    const tool = e.button === 2 ? SELL : this.game.selected;
    this.brush = { id: e.pointerId, last: i, tool, startX: e.clientX, startY: e.clientY };
    this.game.build(i, tool);
  };

  move = (e: PointerEvent) => {
    if (this.game.panel || !e.isPrimary) return;
    const i = this.hover = this.hit(e);
    this.canvas.style.cursor = i < 0 ? 'default' : terminal(i) ? 'pointer' : 'crosshair';
    if (i < 0 || !this.brush || this.brush.id !== e.pointerId || !e.buttons) return;
    if (Math.hypot(e.clientX - this.brush.startX, e.clientY - this.brush.startY) < 4) return;
    // A fast or horizontal drag can cross a tile corner in one mouse event.
    // Fill the intervening orthogonal steps so the teeth still mesh.
    while (this.brush.last !== i) {
      const j = this.brush.last;
      const dx = i % SIZE - j % SIZE, dy = Math.floor(i / SIZE) - Math.floor(j / SIZE);
      this.brush.last += Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * SIZE;
      this.game.build(this.brush.last, this.brush.tool, true);
    }
  };

  up = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.type === 'pointerleave') this.hover = -1;
    if (this.brush?.id === e.pointerId) this.brush = null;
  };

  navigate(key: string) {
    if (key.startsWith('Arrow')) {
      const i = this.hover;
      if (i === -1) this.hover = DRIVE + 1;
      else if (key === 'ArrowRight' && i % SIZE < SIZE - 1) this.hover++;
      else if (key === 'ArrowLeft' && i % SIZE > 0) this.hover--;
      else if (key === 'ArrowDown' && i < DRIVE) this.hover += SIZE;
      else if (key === 'ArrowUp' && i >= SIZE) this.hover -= SIZE;
      this.canvas.focus({ preventScroll: true });
    } else if (this.hover >= 0) {
      // Enter/Delete work after either arrow-key navigation or a mouse click.
      if (key === 'Enter') this.game.build(this.hover);
      if (key === 'Backspace' || key === 'Delete') this.game.build(this.hover, SELL);
    }
  }

  private shower(x: number, y: number, count: number, palette = colors) {
    for (let k = 0; k < count; k++) {
      this.sparks.push({
        x, y, vx: 140 * (Math.random() - 0.5), vy: -14 - Math.random() * 85,
        age: 0, life: 0.25 + Math.random() * 0.46, size: Math.random() < 0.4 ? 2 : 1, palette,
      });
    }
  }

  cue(cue: Cue, index: number, amount: number) {
    if (index < 0) return;
    const { x, y } = sockets[index];
    if ((cue === 'place' || cue === 'tool') && this.game.prefs.motion) this.impacts.set(index, this.time);
    if (!this.game.prefs.effects) return;
    if (cue === 'start' || cue === 'link' || cue === 'milestone') {
      this.flash = 1;
      this.shower(x, y - 10, 26);
    }
    if (cue === 'surge') {
      this.flash = 1.3;
      this.surgeFlash = 1;
      this.shower(sockets[DRIVE].x, sockets[DRIVE].y - 12, 24, cyanColors);
      this.shower(sockets[INLET].x, sockets[INLET].y - 12, 30, colors);
      for (const s of sockets) {
        if (this.game.network.active[s.i] && isTool(this.game.cells[s.i])) {
          this.shower(s.x, s.y - 18, 6, this.game.cells[s.i] === COIL || this.game.cells[s.i] === GEARBOX ? cyanColors : colors);
        }
      }
    }
    if (cue === 'milestone' && this.game.prefs.motion) this.bonusAge = 0;
    if (cue === 'place' || cue === 'remove') this.shower(x, y - 4, 10);
    if (cue === 'tool') {
      const id = this.game.cells[index];
      const pal = id === OILER ? jadeColors : (id === COIL || id === GEARBOX) ? cyanColors : colors;
      this.shower(x, y - 10, 14, pal);
    }
    if (amount >= 1 && (cue === 'income' || cue === 'remove' || cue === 'place' || cue === 'tool')) {
      this.payouts.push({ x, y: y - 32, age: 0, amount });
    }
  }

  private glow(x: number, y: number, rx: number, ry: number, opacity: number, kind = 0) {
    const c = this.c;
    c.globalAlpha = Math.max(0, Math.min(opacity, 1));
    if (kind !== 2) c.globalCompositeOperation = 'lighter';
    c.drawImage(this.glows[kind], Math.round(x - rx), Math.round(y - ry), Math.round(rx * 2), Math.round(ry * 2));
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  private pixelLine(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1) {
    const c = this.c;
    c.fillStyle = color;
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    const half = thickness >> 1;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      c.fillRect(Math.round(x0 + dx * t) - half, Math.round(y0 + dy * t) - half, thickness, thickness);
    }
  }

  private lightning(x0: number, y0: number, x1: number, y1: number, seed: number, color: string, core: string, amp = 5, lift = 0) {
    const segs = 6;
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const pts: [number, number][] = [[x0, y0]];
    for (let s = 1; s < segs; s++) {
      const t = s / segs;
      const jitter = (hash(seed * 31 + s * 17) - 0.5) * 2 * amp;
      const arch = Math.sin(t * Math.PI) * lift;
      pts.push([x0 + dx * t + nx * jitter, y0 + dy * t + ny * jitter - arch]);
    }
    pts.push([x1, y1]);
    for (let s = 0; s < segs; s++) {
      this.pixelLine(pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], color, 2);
    }
    for (let s = 0; s < segs; s++) {
      this.pixelLine(pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], core, 1);
    }
  }

  private background() {
    const { c, w, h, time: t } = this;
    c.fillStyle = '#171423';
    c.fillRect(0, 0, w, h);
    if (!this.sky.naturalWidth) return;
    const s = Math.max(w / 816, h / 459);
    const x = Math.round((w - 816 * s) * (this.tall ? 0.18 : 0.38)), y = Math.round((h - 459 * s) * 0.45);
    c.drawImage(this.sky, x, y, Math.ceil(816 * s), Math.ceil(459 * s));
    const flicker = this.game.prefs.motion ? Math.sin(6 * t) * 0.045 + Math.sin(10.7 * t) * 0.04 : 0;
    for (const [px, py, len] of [[165, 174, 55], [192, 298, 156], [110, 368, 110], [240, 331, 94]]) {
      const xx = Math.round(x + px * s), yy = Math.round(y + py * s);
      this.glow(xx, yy, 35 * s, 49 * s, 0.19 + flicker);
      if (!this.game.prefs.effects) continue;
      for (let i = 0; i < 6; i++) {
        const r = (t * (0.77 + i * 0.033) + i * 0.27) % 1;
        c.fillStyle = i % 2 ? '#ffec7f7a' : '#ffaf3577';
        c.fillRect(Math.round(xx + Math.sin(i * px) * 2 * s), Math.round(yy + r * len * s), 1, Math.round(3 + i * s));
      }
    }
    this.glow(w * 0.18, h, w * 0.36, h * 0.34, 0.27 + flicker);
  }

  private foundry() {
    const { c, w, h, game, tall } = this;
    const scale = tall ? Math.min(1.53, 1 + h / 2800) : 1;
    const x = tall ? Math.round(w * 0.89) : this.cx + 374;
    const y = this.cy - (tall ? Math.round(99 * scale) : 1);
    const ph = Math.ceil(h / scale), origin = Math.round(y / scale);
    const sprite = this.tower.render(ph, origin, game.towerAngle, Math.min(328, 180 + Math.ceil((w - x) / scale)));
    const startShake = game.running && game.elapsed < 0.95;
    const surgeShake = this.surgeFlash > 0.35;
    const rumble = game.prefs.motion && (startShake || surgeShake)
      ? Math.round(Math.sin(this.time * 52) * (surgeShake ? 2 : 1))
      : 0;
    this.glow(x - 64 * scale, y, 160 * scale, 240 * scale, 0.85, 2);
    c.save();
    c.translate(x + rumble, 0);
    c.scale(scale, scale);
    c.drawImage(sprite, -164, 0);
    const t = this.time, pulse = game.prefs.motion ? 0.05 * Math.sin(t * 3) + 0.03 * Math.sin(t * 6.2) : 0;
    const thermalBoost = game.thermal.state === 'hot' ? 0.1 : game.thermal.state === 'overheat' ? 0.22 : 0;
    const surgeBoost = game.surging ? 0.26 : 0;
    const heat = pulse + (game.running ? 0.08 + 0.04 * Math.log1p(game.rpm) + thermalBoost + surgeBoost : 0);
    for (let i = 0; i * 85 < origin + 80; i++) {
      const top = origin - i * 85;
      this.glow(13, top + 8, 119, 51, 0.55, 2);
      this.glow(93, top + 46, 53, 45, 0.32, 2);
      this.glow(-3, top - 8, 77, 48, (i % 2 ? 0.04 : 0.17) + heat / 2, game.surging ? 1 : 0);
    }
    if (this.tower.light) {
      c.globalCompositeOperation = 'lighter';
      c.imageSmoothingEnabled = true;
      c.globalAlpha = Math.min(1, 0.61 + heat);
      c.drawImage(this.tower.light, -164, 0, sprite.width, ph);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      c.imageSmoothingEnabled = false;
    }
    const trailRpm = game.surging ? Math.max(game.rpm, 28) : game.rpm;
    if (game.prefs.effects && trailRpm >= 2) this.tower.trails(c, origin, trailRpm);
    this.glow(0, origin + 163, 150, 85, 0.12 + heat * 0.4);
    this.glow(0, origin + 242, 190, 104, 0.9, 2);
    c.restore();
    const shade = c.createLinearGradient(0, y + 80 * scale, 0, Math.min(y + 260 * scale, h));
    shade.addColorStop(0, '#09091800');
    shade.addColorStop(1, '#0a081575');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    this.glow(w, h, w * 0.3, h * 0.35, 0.085 + pulse / 3);
  }

  private diamond(x: number, y: number, color: string, fill: string) {
    const c = this.c;
    for (let j = -16; j < 16; j++) {
      const d = 32 - Math.abs(j * 2 + 1);
      const edge = Math.min(d, 3);
      c.fillStyle = color;
      c.fillRect(x - d, y + j, edge, 1);
      c.fillRect(x + d - edge, y + j, edge, 1);
      if (d > edge) {
        c.fillStyle = fill;
        c.fillRect(x - d + edge, y + j, (d - edge) * 2, 1);
      }
    }
  }

  private marker(x: number, y: number, strength: number) {
    const c = this.c;
    this.glow(x, y, 18, 9, strength * 0.5, 1);
    c.globalAlpha = strength;
    c.fillStyle = amber;
    c.fillRect(x - 4, y - 3, 8, 1); c.fillRect(x - 4, y + 2, 8, 1);
    for (const dx of [-6, 4]) {
      c.fillRect(x + dx, y - 2, 2, 1); c.fillRect(x + dx, y + 1, 2, 1);
      c.fillRect(x + (dx < 0 ? -7 : 6), y - 1, 1, 2);
    }
    c.globalAlpha = 1;
  }

  private drawAura(index: number, itemId: number) {
    const { game } = this;
    if (itemId === PISTON) {
      for (const j of neighbors(index)) {
        if (terminal(j)) continue;
        const s = sockets[j];
        this.diamond(s.x, s.y, '#ffb84d99', '#ffaa3324');
      }
    } else if (itemId === OILER) {
      for (const j of around3x3(index)) {
        if (terminal(j)) continue;
        const s = sockets[j];
        const adjHot = manhattan(index, j) === 1 && isHotTool(game.cells[j]);
        this.diamond(s.x, s.y, adjHot ? '#8effc8cc' : '#52e8a488', adjHot ? '#3ee69a36' : '#32c4841f');
      }
    } else if (itemId === COIL) {
      for (const j of diamondRange(index, 2)) {
        if (terminal(j)) continue;
        const s = sockets[j];
        this.diamond(s.x, s.y, '#5cd6ff8c', '#38b6ff1f');
      }
      // Preview resonance links to other Arc Coils within Manhattan distance 3
      const src = sockets[index];
      for (const s of sockets) {
        if (s.i !== index && game.cells[s.i] === COIL && manhattan(index, s.i) <= 3) {
          this.diamond(s.x, s.y, '#d699ffcc', '#b86bff33');
          this.c.globalAlpha = 0.7;
          this.pixelLine(src.x, src.y - 36, s.x, s.y - 36, '#d699ff', 1);
          this.c.globalAlpha = 1;
        }
      }
    } else if (itemId === PULLEY) {
      const u = index % SIZE, v = Math.floor(index / SIZE);
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (let step = 1; step < SIZE; step++) {
          const nu = u + du * step, nv = v + dv * step;
          if (nu < 0 || nv < 0 || nu >= SIZE || nv >= SIZE) break;
          const j = nu + nv * SIZE;
          const s = sockets[j];
          if (game.cells[j] === PULLEY) {
            if (step >= 2) this.diamond(s.x, s.y, '#ffd766dd', '#ffbe3b36');
            break;
          }
          if (step >= 2 && !terminal(j)) this.diamond(s.x, s.y, '#ffd76644', '#ffbe3b0d');
        }
      }
    } else if (itemId === GEARBOX) {
      for (const j of neighbors(index)) {
        const s = sockets[j];
        const linked = terminal(j) || isConductive(game.cells[j]);
        this.diamond(s.x, s.y, linked ? '#7fe0ffcc' : '#7fe0ff55', linked ? '#3eb8ff2c' : '#3eb8ff0e');
      }
    }
  }

  private beltStrand(aIdx: number, bIdx: number, front: boolean, active: boolean, preview = false) {
    const { c, game } = this;
    const a = sockets[aIdx], b = sockets[bIdx];
    const ax = a.x, ay = a.y - PULLEY_GROOVE_Y;
    const bx = b.x, by = b.y - PULLEY_GROOVE_Y;
    // Perpendicular in isometric world space so the belt sits tangent to the sheave rim.
    const wx = b.x - a.x, wy = (b.y - a.y) * 2;
    const wlen = Math.hypot(wx, wy) || 1;
    let nx = -wy / wlen, ny = wx / wlen;
    // Ensure `front` is the strand with larger screen y.
    if ((front && ny < 0) || (!front && ny > 0)) { nx = -nx; ny = -ny; }
    const ox = nx * (PULLEY_RADIUS - 1);
    const oy = ny * (PULLEY_RADIUS - 1) * 0.5;
    const x0 = ax + ox, y0 = ay + oy, x1 = bx + ox, y1 = by + oy;
    if (preview) {
      c.globalAlpha = 0.55;
      this.pixelLine(x0, y0, x1, y1, '#ffd966', 2);
      c.globalAlpha = 1;
      return;
    }
    const strap = front ? (active ? '#7e422c' : '#4a312c') : (active ? '#532a20' : '#322223');
    const highlight = front ? (active ? '#c87749' : '#6e493e') : (active ? '#8c4c38' : '#4d3533');
    // Dark outline + leather body + top highlight
    this.pixelLine(x0, y0 + 1, x1, y1 + 1, '#0d0a14', 3);
    this.pixelLine(x0, y0, x1, y1, strap, 2);
    this.pixelLine(x0, y0 - 1, x1, y1 - 1, highlight, 1);
    // Scrolling brass buckle rivets along the moving belt loop
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const spacing = 14;
    const dir = front ? 1 : -1;
    const shift = active ? ((this.beltOffset * dir) % spacing + spacing) % spacing : 0;
    c.fillStyle = active && game.running ? (game.surging ? '#a8f6ff' : '#ffe074') : '#b88346';
    for (let d = shift; d < len; d += spacing) {
      const t = d / len;
      c.fillRect(Math.round(x0 + dx * t), Math.round(y0 + dy * t) - 1, 2, 2);
    }
  }

  private drawBelts(belts: BeltLink[], front: boolean) {
    for (const b of belts) this.beltStrand(b.a, b.b, front, b.active);
  }

  private drawArcs() {
    const { c, game, time } = this;
    const { resonances, active, distance } = game.network;
    const tick = Math.floor(time * 14);
    // Resonance links between paired Arc Coils
    for (let k = 0; k < resonances.length; k++) {
      const r = resonances[k];
      const a = sockets[r.a], b = sockets[r.b];
      const ax = a.x, ay = a.y - 38, bx = b.x, by = b.y - 38;
      if (game.running && game.prefs.effects) {
        this.lightning(ax, ay, bx, by, tick * 19 + k * 7, '#a45be8', '#f2e4ff', 6, 10);
        if (game.surging) {
          this.lightning(ax, ay, bx, by, tick * 23 + k * 13 + 5, '#46c8ff', '#ffffff', 8, 12);
        }
        this.glow((ax + bx) / 2, (ay + by) / 2 - 6, 26, 16, 0.28, 5);
      } else {
        // Subtle idle resonance tether so players see the pairing before spinning
        c.globalAlpha = 0.28 + (game.prefs.motion ? Math.sin(time * 3 + k) * 0.1 : 0);
        this.pixelLine(ax, ay, bx, by, '#c98aff', 1);
        c.globalAlpha = 1;
      }
    }
    if (!game.running || !game.prefs.effects) return;
    // Crackling arcs from each active Arc Coil to 1-2 energized gears in range
    for (const s of sockets) {
      if (game.cells[s.i] !== COIL || !active[s.i]) continue;
      const targets = diamondRange(s.i, 2).filter(j => !terminal(j) && isConductive(game.cells[j]) && distance[j] >= 0);
      if (!targets.length) continue;
      const bolts = game.surging ? 2 : 1;
      for (let b = 0; b < bolts; b++) {
        const pick = targets[(tick + s.i * 3 + b * 5) % targets.length];
        const t = sockets[pick];
        this.lightning(s.x, s.y - 38, t.x, t.y - 11, tick * 13 + s.i * 5 + b, '#2ea8ff', '#e0fbff', 4.5, 6);
        this.glow(t.x, t.y - 11, 12, 8, 0.35, 4);
      }
    }
  }

  private drawBadge(x: number, y: number, text: string, color: string) {
    const c = this.c;
    c.font = '14px "Jersey 10"';
    const w = Math.ceil(c.measureText(text).width) + 6;
    const bx = Math.round(x - w / 2), by = Math.round(y - 11);
    c.fillStyle = '#0c0b16dc';
    c.fillRect(bx, by, w, 12);
    c.fillStyle = color;
    c.fillRect(bx, by, w, 1);
    c.fillText(text, bx + 3, by + 10);
  }

  private connectDrive() {
    const { c, game } = this;
    const x = 212;
    c.fillStyle = '#11101b';
    c.fillRect(x, -12, 29, 20);
    for (const y of [-13, 3]) {
      c.fillStyle = '#171324'; c.fillRect(x - 1, y - 1, 34, 7);
      c.fillStyle = '#7b4230'; c.fillRect(x, y, 32, 4);
      c.fillStyle = '#e8934c'; c.fillRect(x, y, 32, 1);
      c.fillStyle = '#3d3541'; c.fillRect(x + 24, y - 1, 4, 6);
      c.fillStyle = '#927272'; c.fillRect(x + 24, y, 4, 1);
    }
    for (let i = 0; i < 2; i++) {
      const speed = game.surging ? 14 : 6;
      const bright = !game.running || (Math.floor(this.time * speed) + i) % 2;
      c.fillStyle = game.surging && bright ? '#9bf4ff' : (game.network.linked && bright ? '#ffed75' : '#ff7731');
      for (let k = -3; k <= 3; k++) c.fillRect(228 + i * 6 - Math.abs(k), k - 5, 3, 1);
    }
  }

  private steam(x: number, y: number, direction: number, phase: number, alphaScale = 1) {
    const c = this.c;
    if (phase > 2.5) return;
    for (let i = 0; i < 10; i++) {
      const age = (phase - i * 0.072) / 1.75;
      if (age < 0 || age > 1) continue;
      const w = Math.round(9 + age * 38), h = Math.round(w * 0.77);
      const dx = direction * (17 * age + Math.sin(phase * 5 + i) * w * 0.19);
      c.globalAlpha = (1 - age) ** 1.7 * 0.17 * alphaScale;
      c.drawImage(this.vapor, Math.round(x + dx - w / 2), Math.round(y - age * 68 - h / 2), w, h);
    }
    c.globalAlpha = 1;
  }

  private drawToolSprite(id: number, x: number, y: number, bounce: number, spin: number, cellIdx: number, active: boolean, live: boolean) {
    const c = this.c;
    const dx = x - TOOL_CX, dy = y - TOOL_OFFSET_Y - bounce;
    if (id === PISTON) {
      const phase = live ? this.pistonPhase + cellIdx * 0.19 : 0.2;
      c.drawImage(this.tools.pistonFrame(phase), dx, dy);
    } else if (id === OILER) {
      const valve = live ? this.time * 2.2 + cellIdx : (active ? this.time * 0.4 : 0);
      c.drawImage(this.tools.oilerFrame(valve), dx, dy);
    } else if (id === PULLEY) {
      c.drawImage(this.tools.pulleyFrame(spin), dx, dy);
    } else if (id === GEARBOX) {
      c.drawImage(this.tools.gearboxBaseFrame(spin), dx, dy);
      c.drawImage(this.tools.gearboxPinionFrame(-spin * 2.5, active), dx, dy);
    } else if (id === COIL) {
      const crown = live ? this.time * 3.8 + cellIdx : (active ? this.time * 0.9 : 0);
      c.drawImage(this.tools.coilFrame(crown, active), dx, dy);
    }
  }

  private workbench(dt: number) {
    const { c, game, time } = this;
    if (this.lift.naturalWidth) c.drawImage(this.lift, -248, 0);
    if (this.plate.naturalWidth) c.drawImage(this.plate, -248, -128);
    if (game.prefs.effects) {
      this.steam(-174, -30, -1, (time + 0.5) % 9.8);
      this.steam(149, -42, 1, (time + 4.6) % 8.7);
      if (game.running) this.steam(220, -7, 1, game.elapsed % 6);
    }
    const overheat = game.thermal.state === 'overheat';
    const superhot = game.thermal.state === 'hot';
    for (const side of [-1, 1]) {
      for (const [x, y] of [[178, 43], [119, 76], [57, 104], [88, 101], [151, 70]]) {
        const extra = overheat ? 0.22 + Math.sin(time * 9) * 0.1 : superhot ? 0.1 : 0;
        this.glow(side * x, y, 18, 12, 0.24 + Math.sin(time * 2 + x) * 0.035 + extra, game.surging ? 4 : 0);
      }
    }
    const { distance, linked, active, oiled, energized, boost, belts } = game.network;
    const pulse = game.prefs.motion ? Math.cos(time * 4) * 0.18 : 0;
    for (const { i, x, y } of sockets) {
      if (terminal(i)) continue;
      if (!linked && game.guide.includes(i) && !isConductive(game.cells[i])) {
        this.diamond(x, y, '#ffbf5480', '#ffd87e22');
        this.marker(x, y, 0.8 + pulse);
      } else if (!linked && !game.guide.length && game.cells[i] === EMPTY && neighbors(i).some(j => distance[j] >= 0 && sockets[j].x < x)) {
        this.marker(x, y, 0.72 + pulse);
      }
    }

    const tool = this.brush?.tool ?? game.selected;
    const pointer = game.panel ? -1 : this.hover;

    // Show range/synergy aura when placing or inspecting a plate tool.
    if (pointer !== -1 && !terminal(pointer)) {
      const hoveredId = game.cells[pointer];
      if (tool !== SELL && isTool(tool)) {
        this.drawAura(pointer, tool);
      } else if (isTool(hoveredId)) {
        this.drawAura(pointer, hoveredId);
      }
      const { x, y } = sockets[pointer];
      const red = tool === SELL || game.priceAt(pointer, tool) > game.cash;
      this.diamond(x, y, red ? '#ff8264' : '#ffdb76', red ? '#f464503d' : '#ffe29930');
    }

    this.connectDrive();

    // Shadows, sockets, and oiled/energized floor sheen.
    for (const { x, y, i } of byDepth) {
      if (terminal(i)) {
        this.glow(x, y + 3, 60, 31, 0.84, 2);
        c.drawImage(this.gears.sockets[i === INLET ? 1 : 0], x - 35, y - 24);
      } else if (game.cells[i] >= 0) {
        this.glow(x + 1, y + 3, 36, 19, 1, 2);
        c.fillStyle = '#100e1b99';
        c.beginPath(); c.ellipse(x + 2, y + 2, 25, 12, 0, 0, TAU); c.fill();
        if (oiled[i]) this.glow(x, y + 1, 29, 15, game.running ? 0.34 : 0.22, 3);
        if (energized[i] && game.running) this.glow(x, y, 28, 14, 0.22, 4);
      }
    }

    // Back strand of overhead drive belts.
    this.drawBelts(belts, false);

    // Depth-sorted gears, terminals, and animated plate tools.
    for (const { x, y, i } of byDepth) {
      const fixed = terminal(i);
      const cell = game.cells[i];
      const preview = pointer === i && !fixed && tool !== SELL && tool !== cell && !this.brush;
      if (!fixed && cell === EMPTY && !preview) continue;
      const powered = distance[i] !== -1;
      const live = powered && game.running;
      const angle = (x / 32) % 2 ? Math.PI / 12 - game.driveAngle : game.driveAngle;
      const spin = powered ? angle : (x / 32) % 2 ? Math.PI / 12 : 0;
      const impact = this.impacts.get(i);
      const age = impact === undefined ? 2 : time - impact;
      const bounce = age < 0.12 ? Math.round(10 * (1 - age / 0.12) ** 2) : age < 0.23 ? -1 : 0;

      if (fixed) {
        const spriteId = i === DRIVE ? MOTOR : RECEIVER;
        const top = y - 32 - bounce;
        c.drawImage(this.gears.frame(spriteId, spin), x - 30, top);
        const hot = i === INLET;
        const strength = (hot ? 0.45 : 0.34) + pulse * 0.24 + (live ? 0.25 : 0) + (game.surging ? 0.25 : 0);
        this.glow(x, y - 12, 45, 28, strength + this.flash / 4, game.surging ? 4 : hot ? 0 : 1);
        if (!hot && this.bolt.naturalWidth) c.drawImage(this.bolt, x - 6, y - 26, 13, 13);
        if (hot) this.glow(x, y - 19, 15, 12, 0.63 + pulse, linked ? (game.surging ? 4 : 1) : 0);
        continue;
      }

      if (cell !== EMPTY) {
        const isT = isTool(cell);
        const act = active[i];
        const toolLive = act && game.running;
        if (powered && isGear(cell)) {
          this.glow(x, y - 1, 29, 15, live ? (game.surging ? 0.72 : 0.55) : 0.24, game.surging ? 4 : 1);
        }
        if (preview) c.globalAlpha = 0.35;
        if (isT) {
          this.drawToolSprite(cell, x, y, bounce, spin, i, act, toolLive);
        } else {
          c.drawImage(this.gears.frame(cell, spin), x - 30, y - 26 - bounce);
        }
        c.globalAlpha = 1;

        // Live glows & micro-particles on active tools and powered gears.
        if (cell === PISTON && act) {
          this.glow(x, y - 16, 22, 16, toolLive ? 0.45 + 0.15 * Math.sin(this.pistonPhase * TAU + i) : 0.18, 0);
          if (toolLive && game.prefs.effects && !game.panel && Math.random() < dt * 2.5) {
            this.sparks.push({ x: x + (Math.random() - 0.5) * 14, y: y - 26, vx: (Math.random() - 0.5) * 28, vy: -22 - Math.random() * 18, age: 0, life: 0.45, size: 2, palette: ['#78768a', '#9c9eae', '#c6cbdd', '#eef2ff'] });
          }
        } else if (cell === OILER && act) {
          this.glow(x, y - 18, 22, 16, toolLive ? 0.42 : 0.22, 3);
          if (toolLive && game.prefs.effects && !game.panel && Math.random() < dt * 2.2) {
            this.sparks.push({ x: x + (Math.random() < 0.5 ? -14 : 14), y: y - 10, vx: 0, vy: 16, age: 0, life: 0.32, size: 1, palette: jadeColors });
          }
        } else if (cell === GEARBOX && powered) {
          if (act) {
            this.glow(x, y - 21, 20, 14, live ? 0.65 : 0.3, 4);
            if (live && game.prefs.effects && !game.panel && Math.random() < dt * (game.surging ? 8 : 3.5)) {
              this.shower(x, y - 18, 1, cyanColors);
            }
          }
        } else if (cell === COIL && act) {
          this.glow(x, y - 38, 28, 22, toolLive ? 0.72 + pulse * 0.4 : 0.3, 4);
          this.glow(x, y - 22, 22, 18, toolLive ? 0.38 : 0.16, 5);
        } else if (powered && isGear(cell)) {
          const top = y - 26 - bounce;
          const phase = live ? game.elapsed * (game.surging ? 28 : 18) : time * 8;
          const wave = Math.max(0, 1 - Math.abs((phase % 23) - distance[i]) * 0.5);
          const p = live && game.prefs.effects ? wave * 9 : 0;
          const kind = game.surging ? 4 : energized[i] ? 4 : oiled[i] ? 3 : 1;
          this.glow(x, top + 14, 12 + p, 8 + p, live ? 0.65 + 0.35 * wave : 0.27 + 0.38 * wave, kind);
        }

        // Overheat warning smoke/sparks on active hot tools
        if (overheat && toolLive && isHotTool(cell) && game.prefs.effects && !game.panel && Math.random() < dt * 3) {
          this.shower(x, y - 22, 1, colors);
        }
      }

      if (preview) {
        c.globalAlpha = game.priceAt(i) > game.cash ? 0.34 : 0.68;
        if (isTool(tool)) {
          this.drawToolSprite(tool, x, y, 2, angle, i, true, false);
        } else {
          c.drawImage(this.gears.frame(tool, angle), x - 30, y - 28);
        }
        c.globalAlpha = 1;
      }
    }

    // Front strand of overhead drive belts + preview belt when hovering a pulley.
    this.drawBelts(belts, true);
    if (pointer !== -1 && !terminal(pointer) && tool === PULLEY && game.cells[pointer] !== PULLEY) {
      for (const target of previewPulleyTargets(game.cells, pointer)) {
        this.beltStrand(pointer, target, false, true, true);
        this.beltStrand(pointer, target, true, true, true);
      }
    }

    // Crackling Arc Coil lightning & resonance beams.
    this.drawArcs();

    // Hover inspector badge for boosted gears & specialized tools.
    if (pointer !== -1 && !terminal(pointer) && !this.brush && tool !== SELL) {
      const id = game.cells[pointer];
      const p = sockets[pointer];
      const tp = 1 + 0.12 * game.levels[5];
      if (id === GEARBOX && distance[pointer] >= 0) {
        if (active[pointer]) this.drawBadge(p.x, p.y - 30, `x${(1 + 0.18 * tp).toFixed(2)}`, '#7ce8ff');
        else this.drawBadge(p.x, p.y - 30, 'NEED 2', '#ff9b54');
      } else if (id === PULLEY) {
        let sum = 0;
        for (const b of belts) if (b.active && (b.a === pointer || b.b === pointer)) sum += b.span * 6 * tp;
        if (sum > 0) this.drawBadge(p.x, p.y - 36, `+${Math.round(sum)}%`, '#ffe074');
        else this.drawBadge(p.x, p.y - 36, 'ALIGN 2', '#ffbf66');
      } else if (id === COIL && active[pointer]) {
        const res = game.network.resonances.filter(r => r.a === pointer || r.b === pointer).length;
        this.drawBadge(p.x, p.y - 48, res ? `RES x${res}` : `+${Math.round(50 * tp)}%`, res ? '#e2acff' : '#7ce8ff');
      } else if (id !== EMPTY && isConductive(id) && distance[pointer] >= 0 && boost[pointer] > 1.01) {
        this.drawBadge(p.x, p.y - 26, `x${boost[pointer].toFixed(2)}`, '#ffe478');
      }
    }

    if (tool === SELL && pointer >= 0 && game.cells[pointer] !== EMPTY && this.remove.naturalWidth) {
      const p = sockets[pointer];
      c.drawImage(this.remove, p.x - 12, p.y - 24, 24, 24);
    }
    if (!linked && !game.guide.length && game.network.torque === 0 && !game.network.hasTools) {
      const y = -46 + Math.round(game.prefs.motion ? Math.sin(time * 3.7) * 2 : 0);
      this.glow(-192, y, 21, 16, 0.27, 1);
      for (let j = 0; j <= 1; j++) {
        for (let i = -7; i <= 7; i++) {
          const yy = y - Math.abs(i) / 2 + j * 6;
          c.fillStyle = '#261626'; c.fillRect(-193 + i, Math.round(yy) - 1, 3, 6);
        }
        for (let i = -7; i <= 7; i++) {
          const yy = Math.round(y - Math.abs(i) / 2 + j * 6);
          c.fillStyle = '#ffb221'; c.fillRect(-192 + i, yy, 1, 3);
          c.fillStyle = '#fff299'; c.fillRect(-192 + i, yy, 1, 1);
        }
      }
    }
  }

  private embers() {
    const { w, h, c, time: t } = this;
    for (let i = 0; i < motes.length; i++) {
      const fire = i % 3 !== 0;
      const mote = motes[i];
      const age = (mote.phase + t * mote.rate) % 1;
      const x = Math.round(mote.x * w + Math.cos(i + t * 1.16) * 9);
      const y = Math.round(h * (fire ? 1 - age * (i % 2 ? 0.42 : 0.68) : 0.45 - age * 0.5));
      const overSlate = Math.abs(x - this.cx) + 2 * Math.abs(y - this.cy) / this.scaleY < 224;
      const power = Math.sin(age * Math.PI) * (0.78 + 0.21 * Math.cos(t * 4.1 + i)) * (overSlate ? 0.48 : 1);
      if (fire && i % 5 === 0) this.glow(x, y, 7, 7, power * 0.68);
      c.globalAlpha = power;
      c.fillStyle = fire ? colors[i % 4] : '#fdd9a0';
      c.fillRect(x, y, fire && i % 5 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
    c.globalAlpha = 1;
  }

  private particles(dt: number) {
    const { c, game } = this;
    if (!game.prefs.effects) {
      this.sparks.length = this.payouts.length = 0;
      return;
    }
    if (game.running && !game.panel && Math.random() < dt * (2 + Math.sqrt(Math.min(game.rpm, 250)) * (game.surging ? 1.8 : 1))) {
      this.shower(220 + Math.random() * 23, -6, game.surging ? 4 : 3, game.surging ? cyanColors : colors);
    }
    for (const p of this.sparks) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += dt * 202; p.age += dt;
      const a = Math.max(0, 1 - p.age / p.life);
      c.fillStyle = p.palette[Math.floor(a * 3.99)];
      c.globalAlpha = Math.min(1, a * 2);
      c.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    this.sparks = this.sparks.filter(p => p.age < p.life);
    c.font = '18px "Jersey 10"';
    for (const p of this.payouts) {
      p.age += dt;
      const x = Math.round(p.x), y = Math.round(p.y - 24 * Math.sqrt(p.age));
      c.globalAlpha = Math.max(0, Math.min(1, (1 - p.age) * 3));
      if (this.coin.naturalWidth) c.drawImage(this.coin, x - 15, y - 10);
      const label = `+${money(p.amount)}`;
      c.strokeStyle = '#14121e'; c.lineWidth = 3; c.strokeText(label, x - 3, y);
      c.fillStyle = '#ffdf60'; c.fillText(label, x - 3, y);
    }
    c.globalAlpha = 1;
    this.payouts = this.payouts.filter(p => p.age < 1);
  }

  private bonus(dt: number) {
    if (this.bonusAge > 1.4 || !this.coin.naturalWidth) return;
    this.bonusAge += dt;
    const { c, cx, cy } = this;
    const end = this.tall ? 42 : 34;
    for (let i = 0; i < 6; i++) {
      const t = this.bonusAge - i * 0.08;
      if (t < 0 || t > 1) continue;
      const x = Math.round(cx + 192 - (cx + 192 - end) * t ** 1.6);
      const y = Math.round(end + (cy - 24 - end) * (1 - t) ** 2.4 + Math.sin(t * Math.PI) * (i * 3 - 11));
      const w = Math.round(10 * Math.abs(Math.cos(t * 11.5 + i * 2.23))) + 2;
      this.glow(x, y, 12, 12, 0.44, 1);
      c.drawImage(this.coin, x - (w >> 1), y - 6, w, 12);
    }
  }

  draw(dt: number) {
    if (this.w < 1 || this.h < 1) return;
    const { c, game } = this;
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt * 1.7);
    this.surgeFlash = Math.max(0, this.surgeFlash - dt * 1.8);
    if (game.running && !game.panel) {
      const rate = 1.6 + Math.sqrt(Math.min(game.rpm, 220)) * 0.34;
      this.pistonPhase += dt * rate * (game.surging ? 1.4 : 1);
      this.beltOffset += dt * (28 + Math.sqrt(Math.min(game.rpm, 260)) * 11) * (game.surging ? 1.45 : 1);
    }
    this.background();
    this.foundry();
    c.save();
    c.translate(this.cx, this.cy);
    c.scale(1, this.scaleY);
    this.workbench(dt);
    this.particles(dt);
    c.restore();
    if (game.prefs.effects) {
      this.embers();
      this.bonus(dt);
    }
    if (this.surgeFlash > 0 && game.prefs.effects) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(80, 210, 255, ${(this.surgeFlash * 0.14).toFixed(3)})`;
      c.fillRect(0, 0, this.w, this.h);
      c.globalCompositeOperation = 'source-over';
    }
  }
}
