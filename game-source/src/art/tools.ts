import { BLUE, COPPER, FIRE, GOLD, IRON, JADE, Model, PixelSurface, TAU, Texture, VIOLET } from './pixels';

// Shared sprite anchor: (cx=32, cy=42) placed at (x - 32, y - 48) maps z=0
// to y - 6, matching the exact height plane of the normal meshing gears.
export const TOOL_W = 64;
export const TOOL_H = 68;
export const TOOL_CX = 32;
export const TOOL_CY = 42;
export const TOOL_OFFSET_Y = 48;

// Exact screen offset (above socket y) and radius of the Belt Pulley groove.
export const PULLEY_GROOVE_Y = 22;
export const PULLEY_RADIUS = 16;

// Orthogonal grid directions in pixels.ts world space (+u, +v, -u, -v).
const CARDINAL = [Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4, -Math.PI / 4];

function makeSurface() {
  return new PixelSurface(TOOL_W, TOOL_H, TOOL_CX, TOOL_CY);
}

// 1. Steam Piston: bolted base + riveted copper barrel + 4 push-rods + pumping head.
function pistonBase() {
  const m = new Model();
  // Heavy octagonal iron plate
  m.drum(23, -1, 5, IRON + 6, IRON + 3, 8);
  m.drum(21, 0, 2, IRON + 4, IRON + 2, 8);
  // Four side push-rods aimed squarely at orthogonal neighbors
  for (const a of CARDINAL) {
    m.block(a, 12, 24.5, 2, 4, 5.2, IRON + 9, GOLD + 8, IRON + 3, 4.6);
    m.block(a, 22, 25.5, 3, 5, 6.4, GOLD + 10, GOLD + 6, COPPER + 3);
  }
  // Corner anchor bolts
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    m.block(a, 16, 20, 2, 3, 4, GOLD + 10, GOLD + 5, COPPER + 3);
  }
  // Copper cylinder barrel with glowing furnace sight-slit texture
  const barrel = new Texture(16, 16, COPPER + 6);
  barrel.rect(0, 0, 16, 1, COPPER + 9).rect(0, 15, 16, 1, COPPER + 3)
    .rect(0, 1, 1, 14, COPPER + 3).rect(1, 1, 1, 14, COPPER + 8)
    .rect(6, 3, 4, 10, IRON + 2).rect(7, 4, 2, 8, FIRE + 7).rect(7, 6, 2, 4, FIRE + 11);
  const plainBarrel = new Texture(16, 16, COPPER + 6);
  plainBarrel.rect(0, 0, 16, 1, COPPER + 9).rect(0, 15, 16, 1, COPPER + 3)
    .rect(0, 1, 1, 14, COPPER + 3).rect(1, 1, 1, 14, COPPER + 8)
    .rect(7, 3, 2, 2, GOLD + 10).rect(7, 11, 2, 2, GOLD + 9);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8;
    m.wall(a, TAU / 8, 13.5, 15, 14, i % 2 === 1 ? barrel : plainBarrel, 0, 2);
  }
  // Lower and upper brass collars
  m.drum(15.5, 3, 3, GOLD + 9, GOLD + 5, 16);
  m.drum(15.5, 17, 3, GOLD + 10, GOLD + 5, 16);
  m.drum(12, 18, 2, IRON + 3, IRON + 2, 12);
  return m;
}

function pistonHead() {
  const m = new Model();
  // Polished steel rod
  m.drum(5.2, 24, 12, IRON + 12, IRON + 8, 10);
  // Heavy brass hammer cap
  m.drum(12.5, 27, 4, GOLD + 11, GOLD + 6, 12);
  m.drum(10.5, 28, 1, GOLD + 13, GOLD + 8, 12);
  m.drum(5, 29, 2, COPPER + 9, COPPER + 5, 6);
  for (let i = 0; i < 4; i++) {
    m.block(CARDINAL[i], 8.5, 11.5, 28.5, 2, 3, IRON + 11, IRON + 6, IRON + 3);
  }
  return m;
}

// 2. Oil Dripper: jade oil basin + glass reservoir + 4 copper spouts + spinning valve.
function oilerBase() {
  const m = new Model();
  // Outer iron drip tray
  m.drum(23, 0, 6, IRON + 7, IRON + 3, 12);
  m.drum(20.5, 1, 2, JADE + 7, JADE + 4, 12);
  m.drum(17.5, 1.5, 1, JADE + 9, JADE + 5, 12);
  // Four angled copper drip nozzles aimed diagonally & orthogonally
  for (const a of CARDINAL) {
    m.block(a, 11, 22, 11, 3, 4.2, COPPER + 9, COPPER + 6, COPPER + 3, 3.4);
    m.block(a, 19.5, 23, 11, 6, 3.8, COPPER + 10, COPPER + 5, COPPER + 3);
    // Tiny jade drip bead at nozzle tip
    m.block(a, 20.5, 22.5, 5, 2, 2.4, JADE + 11, JADE + 8, JADE + 6);
  }
  // Lower brass pedestal collar
  m.drum(14, 5, 4, GOLD + 9, GOLD + 5, 14);
  // Pressurized jade glass tank with liquid highlight & brass struts
  const glass = new Texture(14, 14, JADE + 6);
  glass.rect(0, 0, 14, 3, JADE + 4).rect(0, 3, 14, 1, JADE + 10)
    .rect(2, 1, 2, 11, JADE + 9).rect(2, 4, 1, 6, JADE + 12)
    .rect(11, 2, 2, 10, JADE + 3);
  for (let i = 0; i < 8; i++) {
    m.wall(i * TAU / 8, TAU / 8, 12, 19, 14, glass, 0, 2);
  }
  for (let i = 0; i < 4; i++) {
    m.block(i * Math.PI / 2, 11.2, 13.4, 20, 15, 3, GOLD + 9, GOLD + 6, COPPER + 3);
  }
  // Upper brass cap & dome
  m.drum(14, 21, 3, GOLD + 10, GOLD + 5, 14);
  m.drum(10, 24, 3, GOLD + 11, GOLD + 6, 12);
  m.drum(3.8, 27, 4, IRON + 10, IRON + 6, 8);
  return m;
}

function oilerValve() {
  const m = new Model();
  // Spinning 4-spoke copper handwheel
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    m.block(a, 2, 10, 29, 2, 3, COPPER + 10, COPPER + 7, COPPER + 4);
  }
  m.band(0, TAU, 8.2, 11.2, 29.5, COPPER + 10, 0, 16);
  m.wall(0, TAU, 11.2, 29.5, 2.5, COPPER + 6, 0, 16);
  m.wall(0, TAU, 8.2, 29.5, 2.5, COPPER + 4, 0, 16, true);
  m.drum(4, 30.5, 2, GOLD + 12, GOLD + 7, 8);
  return m;
}

// 3. Belt Pulley: lower meshing 12-tooth spur gear + tall grooved brass sheave wheel.
function pulleyModel() {
  const m = new Model();
  const pitch = TAU / 12;
  const tooth = new Texture(7, 9, COPPER + 9);
  tooth.frame(0, 0, 7, 9, COPPER + 11, COPPER + 6).rect(1, 7, 5, 2, COPPER + 11);
  const front = new Texture(6, 6, COPPER + 6);
  front.frame(0, 0, 6, 6, COPPER + 8, 1);
  // Lower meshing spur gear (matches standard gear footprint)
  for (let i = 0; i < 12; i++) {
    const a = i * pitch;
    m.block(a, 17, 25.6, 0, 6, 6.8, tooth, front, IRON + 3, 5.7);
    m.wall(a, pitch, 19.4, 1, 7, IRON + 3, 0, 2);
    m.band(a, pitch, 12, 19.8, 1, IRON + 7, 0, 2);
    if (!(i % 2)) m.block(a, 5, 13, 0, 5, 4.4, COPPER + 7, COPPER + 4, IRON + 2);
  }
  // Central vertical steel spindle
  m.drum(7.5, 14, 13, IRON + 9, IRON + 5, 12);
  // Lower flange of grooved sheave
  m.drum(17.5, 14, 2, GOLD + 9, GOLD + 5, 24);
  // Dark recessed belt groove (centered at z=16 -> PULLEY_GROOVE_Y = 22)
  m.drum(14.2, 18, 4, COPPER + 3, COPPER + 2, 24);
  // Upper flange of grooved sheave with 6 spokes & amber tension cap
  m.band(0, TAU, 12.2, 17.8, 20, GOLD + 11, 0, 24);
  m.wall(0, TAU, 17.8, 20, 2.2, GOLD + 6, 0, 24);
  m.wall(0, TAU, 12.2, 20, 2.2, COPPER + 4, 0, 24, true);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    m.block(a, 5, 13, 19.5, 2.5, 3.6, IRON + 10, IRON + 6, IRON + 3);
  }
  m.drum(6.5, 22, 3, COPPER + 10, COPPER + 5, 12);
  m.drum(3.8, 23.5, 2, GOLD + 13, GOLD + 8, 6);
  return m;
}

// 4. Step-Up Gearbox: lower cobalt 12-tooth ring gear + brass housing + fast upper gold pinion.
function gearboxBase() {
  const m = new Model();
  const pitch = TAU / 12;
  const tooth = new Texture(7, 9, BLUE + 9);
  tooth.frame(0, 0, 7, 9, BLUE + 12, BLUE + 6).rect(1, 7, 5, 2, BLUE + 12);
  const front = new Texture(6, 7, BLUE + 6);
  front.frame(0, 0, 6, 7, BLUE + 8, 1);
  const ring = new Texture(9, 9, IRON + 8);
  ring.rect(0, 0, 9, 2, IRON + 4).rect(0, 2, 9, 1, BLUE + 11)
    .rect(0, 6, 9, 2, BLUE + 9).rect(0, 8, 9, 1, IRON + 4)
    .rect(3, 3, 3, 3, GOLD + 5).rect(3, 3, 2, 2, GOLD + 12);
  for (let i = 0; i < 12; i++) {
    const a = i * pitch;
    m.block(a, 17, 25.8, 1, 7, 6.9, tooth, front, BLUE + 3, 5.8);
    m.wall(a, pitch, 19.8, 2, 8, IRON + 3, 0, 2);
    m.band(a, pitch, 13, 20.2, 2, ring, 0, 2);
  }
  // Raised brass planetary collar
  m.drum(14.5, 6, 5, GOLD + 9, GOLD + 4, 16);
  m.drum(12.2, 7.5, 2, IRON + 3, IRON + 2, 12);
  for (let i = 0; i < 6; i++) {
    m.block(i * TAU / 6, 12.2, 15.2, 7.2, 3, 3.2, IRON + 10, IRON + 6, IRON + 3);
  }
  return m;
}

function gearboxPinion(engaged: boolean) {
  const m = new Model();
  const pitch = TAU / 8;
  const tooth = new Texture(6, 6, GOLD + 11);
  tooth.frame(0, 0, 6, 6, GOLD + 13, GOLD + 7);
  for (let i = 0; i < 8; i++) {
    const a = i * pitch;
    m.block(a, 8, 14.5, 13, 5, 5.2, tooth, GOLD + 7, GOLD + 3, 4.2);
  }
  m.drum(10.2, 13.5, 5.5, GOLD + 10, GOLD + 5, 16);
  m.drum(6.2, 15, 2.5, engaged ? BLUE + 11 : IRON + 6, engaged ? BLUE + 7 : IRON + 3, 10);
  m.drum(3.4, 16.5, 2, engaged ? BLUE + 14 : IRON + 9, engaged ? BLUE + 9 : IRON + 4, 8);
  return m;
}

// 5. Arc Coil: violet-trimmed insulator base + copper spire + 3 glowing rings + crown orb.
function coilBase() {
  const m = new Model();
  m.drum(22, 0, 6, IRON + 6, IRON + 3, 8);
  m.drum(18.5, 3, 4, VIOLET + 6, VIOLET + 3, 8);
  for (let i = 0; i < 4; i++) {
    const a = CARDINAL[i];
    m.block(a, 13, 22, 6, 8, 5, IRON + 8, VIOLET + 5, IRON + 2, 3.8);
    m.block(a, 18, 21.5, 7, 2, 3.2, GOLD + 10, GOLD + 5, COPPER + 3);
  }
  // Tapered copper-wound core
  const winding = new Texture(12, 20, COPPER + 6);
  for (let y = 0; y < 20; y += 2) {
    winding.rect(0, y, 12, 1, COPPER + 9).rect(0, y + 1, 12, 1, COPPER + 3);
  }
  m.wall(0, TAU, 7.2, 24, 21, winding, 0, 14);
  m.drum(8.2, 6, 3, GOLD + 9, GOLD + 4, 12);
  // Three stacked toroidal cobalt rings
  for (const [z, r] of [[10, 13.8], [16, 11.4], [22, 9.2]] as const) {
    m.band(0, TAU, r - 3.6, r, z, BLUE + 10, 0, 18);
    m.wall(0, TAU, r, z, 2.6, BLUE + 6, 0, 18);
    m.wall(0, TAU, r - 3.6, z, 2.6, VIOLET + 4, 0, 18, true);
  }
  m.drum(5.2, 26, 3, IRON + 9, IRON + 5, 10);
  return m;
}

function coilCrown(active: boolean) {
  const m = new Model();
  // Orbiting discharge prongs + glowing orb
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    m.block(a, 5, 10.5, 31, 2, 2.2, active ? BLUE + 13 : IRON + 8, active ? VIOLET + 10 : IRON + 4, VIOLET + 4);
  }
  m.drum(7.2, 33, 5, active ? BLUE + 12 : VIOLET + 6, active ? VIOLET + 8 : VIOLET + 3, 12);
  m.drum(5.4, 35, 3, active ? BLUE + 14 : VIOLET + 9, active ? BLUE + 10 : VIOLET + 5, 10);
  m.drum(3.0, 36.2, 1.5, active ? BLUE + 15 : IRON + 10, active ? BLUE + 12 : VIOLET + 6, 8);
  return m;
}

const PISTON_FRAMES = 16;
const OILER_FRAMES = 24;
const PULLEY_FRAMES = 72;
const GEARBOX_BASE_FRAMES = 72;
const PINION_FRAMES = 48;
const COIL_FRAMES = 16;

export class ToolSprites {
  private pBase = pistonBase();
  private pHead = pistonHead();
  private oBase = oilerBase();
  private oValve = oilerValve();
  private pulley = pulleyModel();
  private gbBase = gearboxBase();
  private gbPinionOn = gearboxPinion(true);
  private gbPinionOff = gearboxPinion(false);
  private cBase = coilBase();
  private cCrownOn = coilCrown(true);
  private cCrownOff = coilCrown(false);

  private cache = new Map<string, HTMLCanvasElement>();

  private get(key: string, build: (s: PixelSurface) => void) {
    let img = this.cache.get(key);
    if (!img) {
      const s = makeSurface();
      build(s);
      img = s.finish();
      this.cache.set(key, img);
    }
    return img;
  }

  pistonFrame(phase: number) {
    const step = ((Math.round(phase * PISTON_FRAMES) % PISTON_FRAMES) + PISTON_FRAMES) % PISTON_FRAMES;
    return this.get(`p${step}`, s => {
      // Smooth sharp-downstroke reciprocating motion (0..8px stroke)
      const t = step / PISTON_FRAMES * TAU;
      const lift = Math.round((0.5 - 0.5 * Math.cos(t)) * 8);
      s.draw(this.pBase, 0);
      s.draw(this.pHead, 0, lift - 4);
    });
  }

  oilerFrame(angle: number) {
    const step = ((Math.round(angle * OILER_FRAMES * 4 / TAU) % OILER_FRAMES) + OILER_FRAMES) % OILER_FRAMES;
    return this.get(`o${step}`, s => {
      s.draw(this.oBase, 0);
      s.draw(this.oValve, step / OILER_FRAMES * TAU / 4);
    });
  }

  pulleyFrame(angle: number) {
    const step = ((Math.round(angle * PULLEY_FRAMES * 6 / TAU) % PULLEY_FRAMES) + PULLEY_FRAMES) % PULLEY_FRAMES;
    return this.get(`b${step}`, s => {
      s.draw(this.pulley, step / PULLEY_FRAMES * TAU / 6);
    });
  }

  gearboxBaseFrame(angle: number) {
    const step = ((Math.round(angle * GEARBOX_BASE_FRAMES * 6 / TAU) % GEARBOX_BASE_FRAMES) + GEARBOX_BASE_FRAMES) % GEARBOX_BASE_FRAMES;
    return this.get(`gb${step}`, s => {
      s.draw(this.gbBase, step / GEARBOX_BASE_FRAMES * TAU / 6);
    });
  }

  gearboxPinionFrame(angle: number, engaged: boolean) {
    const step = ((Math.round(angle * PINION_FRAMES * 8 / TAU) % PINION_FRAMES) + PINION_FRAMES) % PINION_FRAMES;
    return this.get(`gp${engaged ? 1 : 0}_${step}`, s => {
      s.draw(engaged ? this.gbPinionOn : this.gbPinionOff, step / PINION_FRAMES * TAU / 8);
    });
  }

  coilFrame(angle: number, active: boolean) {
    const step = ((Math.round(angle * COIL_FRAMES * 4 / TAU) % COIL_FRAMES) + COIL_FRAMES) % COIL_FRAMES;
    return this.get(`c${active ? 1 : 0}_${step}`, s => {
      s.draw(this.cBase, 0);
      const bob = active ? Math.round(Math.sin(step / COIL_FRAMES * TAU) * 1.2) : 0;
      s.draw(active ? this.cCrownOn : this.cCrownOff, step / COIL_FRAMES * TAU / 4, bob);
    });
  }
}
