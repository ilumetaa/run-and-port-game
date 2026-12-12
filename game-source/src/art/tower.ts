import { COPPER, FIRE, GOLD, IRON, Model, PixelSurface, TAU, Texture } from './pixels';

function random(seed: number) {
  return (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(n * seed / 4294967296);
  };
}

function bolt(t: Texture, x: number, y: number, metal: number, tall = false) {
  const h = tall ? 8 : 5;
  y -= h >> 1;
  t.rect(x - 1, y, 3, h, 1).rect(x - 2, y + 1, 5, h - 2, 1)
    .rect(x - 1, y + 1, 3, h - 2, metal + 5).rect(x - 1, y + 1, 3, h - 3, metal + 8)
    .rect(x - 1, y + 1, 2, tall ? 2 : 1, metal + 12);
}

function plate(w: number, h: number, base: number, seed: number, top = false) {
  const n = random(seed * 377 + w + 64 * h);
  const t = new Texture(w, h, base);
  // Small clusters of wear, rather than independent pixel noise.
  for (let k = 0; k < w * h / 35; k++) {
    const x = n(w), y = n(h), size = n(6) + 1;
    const ink = base + (n(2) ? 1 : -1);
    t.rect(x, y, size, size, ink).rect(x + n(5) - 2, y + 2, size + 1, size + n(5), ink);
  }
  for (let k = 0; k < 4; k++) {
    let x = n(w), y = n(h);
    for (let i = 0; i < n(6) + 1; i++) {
      t.rect(x, y, 1 + n(3), n(4) + 1, base + n(4) - 2);
      x += n(2); y -= n(3);
    }
  }
  if (n(3) || !top) {
    let x = n(w);
    for (let i = 0; i < 6; i++) {
      const level = n(3) + (top ? 4 : 2);
      const y = h - 1 - n(Math.max(1, h / 3));
      t.rect(x, y, n(4) + 1, h - y, COPPER + level);
      x += n(4) - 2;
    }
  }
  return t;
}

function tooth(metal: number, seed: number, big: boolean) {
  const cap = plate(28, 32, metal + 7, seed, true);
  cap.frame(0, 0, 28, 32, metal + 3, metal + 2)
    .frame(1, 0, 26, 31, metal + 10, metal + 9)
    .rect(1, 30, 17, 1, metal + 12).rect(2, 29, 8, 1, metal + 10)
    .rect(2, 9, 1, 16, metal + 9).rect(2, 27, 4, 2, metal + 10)
    .rect(19, 30, 4, 1, metal + 11);
  const face = plate(26, 28, metal + 5, seed);
  face.frame(0, 0, 26, 28, metal + 2, 1).rect(1, 1, 24, 1, metal + 8)
    .rect(1, 1, 1, 25, metal + 7).rect(2, 2, 1, 13, metal + 6).rect(23, 3, 1, 21, metal + 3)
    .rect(2, 25, 22, 2, metal + 3).rect(2, 26, 21, 1, COPPER + 5);
  if (big || metal === GOLD) {
    for (const x of [5, 20]) {
      bolt(face, x, 5, COPPER);
      bolt(face, x, 21, COPPER);
    }
  } else {
    face.rect(4, 19, 18, 1, metal + 4).rect(3, 20, 18, 1, metal + 6);
  }
  const side = plate(26, 28, metal + 3, seed * 107);
  side.frame(0, 0, 26, 28, 1, 1).rect(1, 1, 24, 1, metal + 5)
    .rect(1, 25, 24, 2, metal + 2).rect(14, 26, 9, 1, COPPER + 4);
  // Index marks make a revolution readable even at high speed.
  if (big && seed % 6 === 1) {
    cap.rect(1, 16, 26, 11, 2);
    for (let x = 1; x < 27; x++) {
      for (let y = 17; y < 26; y++) {
        if ((x + y) % 12 < 6) cap.rect(x, y, 1, 1, GOLD + (y === 17 ? 10 : 8));
      }
    }
    face.rect(1, 10, 24, 7, 2).rect(1, 11, 24, 5, GOLD + 6).rect(1, 11, 24, 1, GOLD + 9);
  } else if (!big && metal === IRON && seed % 4 === 1) {
    face.rect(5, 4, 16, 18, 2);
    for (let x = 7; x <= 17; x += 5) {
      face.rect(x, 6, 3, 14, FIRE + 5).rect(x, 7, 3, 12, FIRE + 8).rect(x + 1, 9, 1, 6, FIRE + 11);
    }
  }
  return { cap, face, side };
}

function ringPlate(style: number, seed: number) {
  const brass = style === 1;
  const metal = brass ? GOLD : IRON;
  const trim = style === 2 ? IRON : GOLD;
  const t = plate(42, 38, metal + 6, seed, true);
  t.rect(0, 0, 42, 2, 1).rect(0, 2, 42, 1, trim + 12).rect(0, 3, 42, 3, trim + 7)
    .rect(0, 6, 42, 1, trim + 4).rect(0, 7, 42, 2, 2).rect(0, 9, 42, 1, metal + 9);
  t.rect(0, 29, 42, 2, 1).rect(0, 31, 42, 1, trim + 10).rect(0, 32, 42, 4, trim + 8)
    .rect(0, 35, 42, 1, trim + 11).rect(0, 36, 42, 1, trim + 5).rect(0, 37, 42, 1, 1);
  if (style === 2) {
    t.rect(0, 10, 2, 19, 1).rect(2, 10, 1, 19, 9);
    bolt(t, 10, 19, GOLD, true); bolt(t, 33, 19, GOLD, true);
    t.rect(18, 11, 6, 16, 2).rect(19, 13, 4, 13, GOLD + 6);
  } else if (brass) {
    t.rect(0, 9, 1, 21, COPPER + 3).rect(1, 9, 1, 21, GOLD + 9);
    bolt(t, 21, 19, IRON, true);
  } else {
    t.rect(8, 14, 26, 11, 8).rect(8, 13, 26, 11, 1)
      .rect(10, 16, 22, 6, FIRE + 4).rect(11, 16, 20, 4, FIRE + 8).rect(12, 17, 18, 2, FIRE + 11);
  }
  return t;
}

function wheel(radius: number, count: number, thickness: number, style: number) {
  const model = new Model(), a = TAU / count;
  const metal = style === 1 ? GOLD : IRON;
  const wall = radius * 0.816, rim = radius * 0.572;
  const width = radius * a * 0.48;
  const wallTex = plate(40, 28, metal + 3, count);
  wallTex.rect(0, 1, 40, 1, metal + 5).rect(0, 25, 40, 2, COPPER + 5).rect(0, 27, 40, 1, 1);
  for (const x of [15, 25]) {
    bolt(wallTex, x, 6, GOLD); bolt(wallTex, x, 20, GOLD);
  }
  const clamp = plate(15, 36, COPPER + 7, count);
  clamp.frame(0, 0, 15, 36, 1).frame(1, 1, 13, 34, COPPER + 10, COPPER + 5);
  bolt(clamp, 7, 17, IRON, true);
  const spoke = plate(20, 45, metal + 5, count, true);
  spoke.frame(0, 0, 20, 45, 2, 1).frame(1, 0, 18, 45, metal + 9, metal + 7);
  if (style !== 0) spoke.rect(7, 3, 6, 36, metal + 3).rect(9, 4, 2, 36, COPPER + 6);
  for (let i = 0; i < count; i++) {
    const angle = i * a;
    const t = tooth(metal, i, style === 0);
    model.block(angle, wall - 5, radius, 0, thickness, width, t.cap, t.face, t.side, width * 0.91);
    model.wall(angle + a * 0.5, a, wall, 0, thickness, wallTex, -0.4);
    model.wall(angle, a, rim, 3, thickness, COPPER + 2, -1, 4, true);
    model.wall(angle, a, wall + 1, 4, 5, metal + 3);
    model.band(angle + (style === 0 ? a * 0.5 : 0), a, rim, wall + 1, 4, ringPlate(style, i));
    if (style === 0) {
      model.block(angle, rim - 2, wall + 2, 6, 8, width * 0.5, clamp, COPPER + 5, COPPER + 3);
    }
    if (i % 2 === 0) {
      model.block(angle, 36, rim + 4, -3, thickness * 0.58, width * 0.8, spoke, metal + 4, metal + 2);
    }
  }
  model.drum(50, 0, thickness, 4, 2);
  return model;
}

function column() {
  const model = new Model();
  const flange = plate(21, 15, 6, 2, true);
  flange.rect(0, 0, 21, 2, 2).rect(0, 13, 21, 2, 9);
  bolt(flange, 10, 7, COPPER, true);
  const shaft = plate(22, 50, COPPER + 3, 31);
  shaft.frame(0, 0, 22, 50, 2, 1).rect(3, 5, 16, 39, 1).rect(5, 3, 12, 43, 1)
    .rect(5, 6, 12, 37, FIRE + 6).rect(7, 5, 8, 39, FIRE + 8)
    .rect(6, 9, 10, 31, FIRE + 9).rect(7, 20, 8, 20, FIRE + 11)
    .rect(9, 27, 4, 13, FIRE + 12).rect(6, 6, 1, 32, FIRE + 8);
  const side = plate(24, 15, 4, 723);
  side.rect(1, 1, 24, 2, 6).rect(0, 13, 24, 1, 1);
  model.drum(51, 86, 87, 1, 1);
  for (let i = 0; i < 16; i++) {
    const a = TAU * i / 16, step = TAU / 16;
    model.band(a, step, 47, 62, 9, flange);
    model.wall(a, step, 62, 9, 15, side);
    model.wall(a, step, 54, 65, 53, shaft);
    if (i % 4 === 0) {
      model.block(a + step / 2, 50, 58, 74, 64, 7, 4, COPPER + 5, 2);
      model.block(a + step / 2, 50, 59, 23, 5, 9, GOLD + 6, GOLD + 4, 2);
    }
  }
  model.drum(56, 15, 6, COPPER + 5, COPPER + 3);
  model.wall(0, TAU, 57, 14, 2, GOLD + 7, 0, 42);
  model.drum(59, 70, 9, 4, 2);
  model.wall(0, TAU, 60, 63, 2, COPPER + 6, 0, 42);
  return model;
}

function foundation() {
  const model = new Model();
  const pipe = plate(16, 180, 3, 123);
  pipe.rect(0, 0, 2, 180, 1).rect(2, 0, 1, 180, 5).rect(4, 0, 4, 180, 4).rect(12, 0, 5, 180, 1);
  const vents = new Texture(30, 38, 2);
  for (const x of [3, 11, 19]) {
    vents.rect(x, 3, 7, 32, 1).rect(x + 1, 4, 5, 29, FIRE + 5)
      .rect(x + 1, 7, 5, 22, FIRE + 8).rect(x + 2, 10, 3, 14, FIRE + 11);
  }
  const armor = plate(35, 58, 4, 51);
  armor.frame(0, 0, 35, 58, 1).frame(1, 1, 33, 56, 7, 2)
    .frame(5, 10, 25, 36, 2, 6).rect(6, 11, 23, 34, 3);
  for (const x of [6, 28]) {
    bolt(armor, x, 6, COPPER); bolt(armor, x, 51, COPPER);
  }
  for (let i = 0; i < 6; i++) {
    armor.rect(10, 17 + i * 4, 15, 3, 1).rect(10, 18 + i * 4, 15, 1, i % 2 ? 3 : COPPER + 3);
  }
  const belt = plate(28, 14, 4, 24);
  belt.frame(0, 0, 28, 14, 6, 1).rect(1, 1, 1, 12, 2);
  bolt(belt, 6, 6, COPPER); bolt(belt, 21, 6, COPPER);
  model.drum(106, -25, 630, 2, 1);
  model.drum(126, -61, 19, 4, 3);
  model.drum(124, -118, 24, 2, 3);
  model.wall(0, TAU, 115, -33, 30, FIRE + 7, 0, 60);
  model.wall(0, TAU, 128, -63, 3, COPPER + 6, 0, 60);
  for (let i = 0; i < 24; i++) {
    const a = TAU * i / 24, step = TAU / 24;
    model.wall(a, step, 116, -31, 29, vents, -1);
    model.wall(a, step, 127, -66, 14, belt, -1);
    model.wall(a, step, 115, -85, 32, vents, -2);
    model.wall(a, step, 125, -126, 18, belt, -1);
    model.block(a, 100, 115, -143, 440, 24, 2, pipe, 1, 23, -1);
    if (i % 2 === 0) {
      model.block(a, 104, 136, -48, 96, 36, 5, armor, 1, 34, -1);
      model.block(a, 105, 139, -53, 16, 36, 6, belt, 1, 36, -1);
      model.block(a, 105, 139, -128, 16, 36, 4, belt, 1, 36, -1);
      model.block(a, 110, 131, -144, 440, 21, 1, pipe, 1, 21, -1);
    }
  }
  return model;
}

const tiers = [
  { radius: 157, teeth: 18, h: 29, style: 0, ratio: 1, phase: 0.09 },
  { radius: 122, teeth: 14, h: 24, style: 1, ratio: -1.28, phase: -0.06 },
  { radius: 151, teeth: 16, h: 31, style: 2, ratio: 1.06, phase: 0.18 },
  { radius: 133, teeth: 16, h: 25, style: 0, ratio: -1.19, phase: -0.04 },
];

export class Tower {
  private cogs = tiers.map(t => wheel(t.radius, t.teeth, t.h, t.style));
  private axle = column();
  private base = foundation();
  private sprite?: PixelSurface;
  private last = NaN;
  private restore = () => {};
  light?: HTMLCanvasElement;

  trails(c: CanvasRenderingContext2D, cy: number, rpm: number) {
    const speed = Math.min(1, Math.sqrt((rpm - 2) / 72));
    for (let i = 0; i * 85 < cy + 80; i++) {
      const t = tiers[i % tiers.length];
      for (let k = 0; k < 6; k++) {
        const angle = t.phase + this.last * t.ratio + TAU * k / 6;
        const radius = t.radius + 2 + k % 3 * 2;
        if (Math.sin(angle) < 0.12) continue;
        for (let p = 0; p < 14; p++) {
          const a = angle - p * 0.02 * t.ratio * speed;
          c.globalAlpha = speed * (1 - p / 14) * 0.8;
          c.fillStyle = p < 3 ? '#ffdb58' : '#ff6924';
          c.fillRect(Math.round(Math.cos(a) * radius), Math.round(cy - 85 * i + Math.sin(a) * radius * 0.5 + k * 3), 2, 1);
        }
      }
    }
    c.globalAlpha = 1;
  }

  render(height: number, cy: number, angle: number, width = 328) {
    height = Math.max(1, Math.floor(height));
    width = Math.max(1, Math.floor(width));
    if (!this.sprite || this.sprite.h !== height || this.sprite.cy !== cy || this.sprite.w !== width) {
      this.sprite = new PixelSurface(width, height, 164, cy);
      // Cache the stationary parts *with* their depth buffer. Moving teeth
      // still pass in front of and behind the pipes without redrawing them.
      this.sprite.draw(this.base, 0.02);
      for (let i = 0; i * 85 < cy + 120; i++) this.sprite.draw(this.axle, 0.1 + i * 0.23, i * 85);
      this.restore = this.sprite.snapshot();
      this.last = NaN;
    }
    const image = this.sprite;
    if (this.last === angle) return image.canvas;
    this.restore();
    for (let i = 0; i * 85 < cy + 120; i++) {
      const k = i % tiers.length, t = tiers[k];
      image.draw(this.cogs[k], t.phase + angle * t.ratio, i * 85);
    }
    this.last = angle;
    this.light = image.bloom();
    return image.finish();
  }
}