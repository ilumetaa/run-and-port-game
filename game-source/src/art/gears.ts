import { BLUE, COPPER, FIRE, GOLD, IRON, Model, PixelSurface, RED, TAU, Texture, VIOLET } from './pixels';

const materials = [IRON, GOLD, BLUE, RED, VIOLET, GOLD, COPPER];
export const MOTOR = 5, RECEIVER = 6;
const phases = 72;

function gear(type: number) {
  const m = new Model();
  const mat = materials[type];
  const fixed = type >= MOTOR;
  const hot = type === RECEIVER;
  const h = fixed ? 9 : 6;
  const pitch = TAU / 12;
  const trim = hot ? IRON : mat;
  const tooth = new Texture(7, 9, mat + 10);
  tooth.frame(0, 0, 7, 9, mat + 12, mat + 7).rect(1, 7, 5, 2, mat + 12);
  const front = new Texture(6, h, mat + 6);
  front.frame(0, 0, 6, h, mat + 8, 1).rect(1, h - 2, 4, 1, mat + 4);
  const ring = new Texture(9, 9, mat + 9);
  ring.rect(0, 0, 9, 2, mat + 4).rect(0, 2, 9, 1, mat + 12)
    .rect(0, 6, 9, 2, mat + 11).rect(0, 8, 9, 1, mat + 5);
  if (fixed || type > 1) {
    ring.rect(3, 3, 3, 3, trim + 4).rect(3, 3, 2, 2, trim + 13);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * pitch;
    m.block(a, 17, fixed ? 27 : 25.8, 0, h, 6.9, tooth, front, trim + 3, 5.8);
    m.wall(a, pitch, 19.6, 1, h + 1, trim + 3, 0, 2);
    m.wall(a, pitch, 13, 1, h, mat + 3, 0, 2, true);
    m.band(a, pitch, 13, 20.1, 1, ring, 0, 2);
    if (!(i % 2)) m.block(a, 5, 14, 0, h - 1, 4.8, mat + 8, trim + 5, mat + 2);
  }
  if (fixed) {
    m.drum(16, 3, 6, trim + 8, trim + 3);
    m.drum(13, 5, 3, hot ? FIRE + 10 : GOLD + 13, trim + 3);
    m.drum(11, 6, 2, hot ? COPPER + 3 : 2, 2);
    if (hot) {
      m.drum(7, 8, 2, FIRE + 9, FIRE + 5, 8);
      m.drum(4, 9, 1, FIRE + 13, FIRE + 10, 8);
    }
  } else {
    m.drum(8.5, 3, h, mat + 11, mat + 5, 18);
    m.drum(6.3, 4, 2, mat + 4, mat + 8, 8);
    m.drum(4.6, 6, 2, type === 0 ? GOLD + 9 : IRON + 11, COPPER + 4, 6);
  }
  return m;
}

function stand(hot: boolean) {
  const model = new Model();
  const material = hot ? COPPER : GOLD;
  model.drum(32, 0, 4, IRON + 4, 2, 12);
  model.drum(30.5, 2, 2, material + 8, material + 4, 12);
  model.drum(29, 3, 2, 2, 2, 12);
  model.drum(24, 4, 1, hot ? FIRE + 7 : GOLD + 9, 1, 24);
  model.drum(21, 5, 2, 1, 1, 24);
  for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12;
    model.block(a, 27, 32, 4, 5, 6, 7, 3, 1);
  }
  const sprite = new PixelSurface(70, 50, 35, 24);
  sprite.draw(model, Math.PI / 12);
  return sprite.finish();
}

// Six spokes give a 60-degree repeat. Only rasterize a phase on first use;
// every gear of the same material then shares that small sprite sheet.
export class GearSprites {
  private models = materials.map((_, index) => gear(index));
  private cache = new Map<number, HTMLCanvasElement>();
  sockets = [stand(false), stand(true)];

  frame(type: number, angle: number) {
    const step = (Math.round(angle * phases * 6 / TAU) % phases + phases) % phases;
    const key = type * phases + step;
    let frame = this.cache.get(key);
    if (!frame) {
      const sprite = new PixelSurface(60, 46, 30, 20);
      sprite.draw(this.models[type], step / phases * TAU / 6);
      frame = sprite.finish();
      this.cache.set(key, frame);
    }
    return frame;
  }
}