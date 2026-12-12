export const SIZE = 7;
export const DRIVE = SIZE * (SIZE - 1);
export const INLET = SIZE - 1;
export const EMPTY = -1;
export const SELL = -1;
export const CYCLE = 12;
export const SURGE_DURATION = 3.5;
export const SURGE_MULT = 1.75;
export const SAVE_KEY = 'gearspire.foundry.v1';

// Item IDs: 0..4 are standard gears, 5..9 are specialized plate tools.
export const PISTON = 5;
export const OILER = 6;
export const PULLEY = 7;
export const GEARBOX = 8;
export const COIL = 9;

export type ItemDef = {
  id: number;
  name: string;
  icon: string;
  kind: 'gear' | 'tool';
  conducts: boolean;
  price: number;
  torque: number;
  heat: number;
  short: string;
  detail: string;
};

export const items: ItemDef[] = [
  { id: 0, name: 'Iron gear', icon: 'gear0', kind: 'gear', conducts: true, price: 10, torque: 1, heat: 0, short: '+1 torque', detail: 'Basic meshing gear.' },
  { id: 1, name: 'Brass gear', icon: 'gear1', kind: 'gear', conducts: true, price: 50, torque: 4, heat: 0, short: '+4 torque', detail: 'Sturdy forged gear.' },
  { id: 2, name: 'Cobalt gear', icon: 'gear2', kind: 'gear', conducts: true, price: 250, torque: 16, heat: 0, short: '+16 torque', detail: 'Hardened alloy gear.' },
  { id: 3, name: 'Ember gear', icon: 'gear3', kind: 'gear', conducts: true, price: 1000, torque: 56, heat: 0, short: '+56 torque', detail: 'Furnace-tempered gear.' },
  { id: 4, name: 'Aether gear', icon: 'gear4', kind: 'gear', conducts: true, price: 5000, torque: 220, heat: 0, short: '+220 torque', detail: 'Peak-density core gear.' },
  { id: PISTON, name: 'Steam piston', icon: 'tool0', kind: 'tool', conducts: false, price: 120, torque: 8, heat: 6, short: '+60% adj torque', detail: 'Boosts 4 edge-adjacent gears +60% & adds +8 torque. +6 heat.' },
  { id: OILER, name: 'Oil dripper', icon: 'tool1', kind: 'tool', conducts: false, price: 200, torque: 0, heat: -10, short: '3x3 oil & cool', detail: '3x3 aura: +35% torque, +2% speed/gear, cools 10 heat (+4/adj hot).' },
  { id: PULLEY, name: 'Belt pulley', icon: 'tool2', kind: 'tool', conducts: true, price: 350, torque: 4, heat: 0, short: 'Belt +6%/tile', detail: 'Conducts! Links aligned pulleys with a belt. +6% speed per tile.' },
  { id: GEARBOX, name: 'Step-up box', icon: 'tool3', kind: 'tool', conducts: true, price: 600, torque: 6, heat: 16, short: 'x1.18 RPM ratio', detail: 'Conducts! With 2+ powered links, multiplies RPM x1.18 (softens past 4). +16 heat (+6 if touching another box).' },
  { id: COIL, name: 'Arc coil', icon: 'tool4', kind: 'tool', conducts: false, price: 1800, torque: 0, heat: 22, short: 'Range 2 +50%', detail: '+50% torque in diamond range 2. Pairs within 3 resonate +25% RPM. +22 heat.' },
];

export const gears = items.slice(0, 5);
export const tools = items.slice(5);
export const RESERVE = (2 * SIZE - 3) * items[0].price;

// Keep indices 0..3 stable for backward compatibility with existing saves.
export const upgrades = [
  { name: 'Drive shaft', icon: 'gear1', description: '+35% base speed per level.', cost: 100, scale: 3, max: 8 },
  { name: 'Coin press', icon: 'coin', description: '+25% coins per RPM per level.', cost: 40, scale: 4, max: 8 },
  { name: 'Loop bonus', icon: 'gear2', description: '+1% speed per 2x2 gear square per level.', cost: 400, scale: 5, max: 5 },
  { name: 'Flywheel', icon: 'gear4', description: 'Keep spinning past 12 seconds until you press STOP.', cost: 1200, scale: 1, max: 1 },
  { name: 'Radiator fins', icon: 'tool1', description: '+18 heat capacity & +15% oiler cooling per level.', cost: 250, scale: 3, max: 6 },
  { name: 'Precision tooling', icon: 'tool3', description: '+12% bonus strength from all plate tools per level.', cost: 600, scale: 3.5, max: 6 },
];

export const UPGRADE_ORDER = [0, 1, 2, 4, 5, 3];

export const goals: [number, number][] = [
  [0.5, 75], [1, 120], [3, 300], [6, 600], [12, 1200], [25, 2500],
  [50, 5000], [80, 8000], [100, 12000], [125, 50000],
  [175, 85000], [250, 160000], [400, 340000], [650, 720000], [1000, 1500000], [1600, 3200000], [2500, 7000000],
];

export type Panel = 'upgrades' | 'settings' | 'help' | 'reset';
export type Tab = 'gears' | 'tools';
export type Cue = 'place' | 'tool' | 'remove' | 'click' | 'warning' | 'link' | 'start' | 'finish' | 'milestone' | 'upgrade' | 'income' | 'surge';
export type Pref = 'sound' | 'effects' | 'motion';

export type BeltLink = { a: number; b: number; span: number; active: boolean };
export type ArcLink = { a: number; b: number };
export type ThermalState = 'cool' | 'hot' | 'overheat';

export type Network = {
  distance: number[];
  linked: boolean;
  torque: number;
  loops: number;
  value: number;
  belts: BeltLink[];
  resonances: ArcLink[];
  active: boolean[];
  oiled: boolean[];
  energized: boolean[];
  boost: number[];
  rawHeat: number;
  cooling: number;
  heat: number;
  heatCap: number;
  ratioMult: number;
  beltBonus: number;
  oilSpeedBonus: number;
  resonanceBonus: number;
  speedMult: number;
  activePistons: number;
  activeCoils: number;
  engagedBoxes: number;
  oiledCount: number;
  hasTools: boolean;
};

export function money(value: number) {
  const n = Math.floor(value);
  if (n < 10000) return n.toLocaleString('en-US');
  const unit = n >= 1e9 ? 1e9 : n >= 1e6 ? 1e6 : 1000;
  return `${Math.floor(n / unit * 10) / 10}${unit === 1000 ? 'K' : unit === 1e6 ? 'M' : 'B'}`;
}

export function rpmText(rpm: number) {
  if (rpm < 100) return rpm.toFixed(2);
  if (rpm < 1000) return rpm.toFixed(1);
  if (rpm < 10000) return Math.round(rpm).toLocaleString('en-US');
  return money(rpm);
}

export function terminal(index: number) {
  return index === DRIVE || index === INLET;
}

export function isGear(id: number) {
  return id >= 0 && id < 5;
}

export function isTool(id: number) {
  return id >= 5 && id < items.length;
}

export function isConductive(id: number) {
  return id >= 0 && !!items[id]?.conducts;
}

export function isHotTool(id: number) {
  return id === PISTON || id === GEARBOX || id === COIL;
}

export function neighbors(i: number) {
  const out: number[] = [];
  if (i % SIZE < SIZE - 1) out.push(i + 1);
  if (i >= SIZE) out.push(i - SIZE);
  if (i % SIZE > 0) out.push(i - 1);
  if (i < SIZE * (SIZE - 1)) out.push(i + SIZE);
  return out;
}

export function around3x3(i: number) {
  const u = i % SIZE, v = Math.floor(i / SIZE);
  const out: number[] = [];
  for (let dv = -1; dv <= 1; dv++) {
    for (let du = -1; du <= 1; du++) {
      if (!du && !dv) continue;
      const nu = u + du, nv = v + dv;
      if (nu >= 0 && nv >= 0 && nu < SIZE && nv < SIZE) out.push(nu + nv * SIZE);
    }
  }
  return out;
}

export function manhattan(a: number, b: number) {
  return Math.abs((a % SIZE) - (b % SIZE)) + Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
}

export function diamondRange(i: number, radius: number) {
  const u = i % SIZE, v = Math.floor(i / SIZE);
  const out: number[] = [];
  for (let dv = -radius; dv <= radius; dv++) {
    for (let du = -radius; du <= radius; du++) {
      const d = Math.abs(du) + Math.abs(dv);
      if (d === 0 || d > radius) continue;
      const nu = u + du, nv = v + dv;
      if (nu >= 0 && nv >= 0 && nu < SIZE && nv < SIZE) out.push(nu + nv * SIZE);
    }
  }
  return out;
}

export function findBelts(cells: number[]): BeltLink[] {
  const belts: BeltLink[] = [];
  for (let v = 0; v < SIZE; v++) {
    for (let u = 0; u < SIZE; u++) {
      const i = u + v * SIZE;
      if (cells[i] !== PULLEY) continue;
      // Scan +u and +v so each nearest-aligned pair is emitted once.
      for (let nu = u + 1; nu < SIZE; nu++) {
        const j = nu + v * SIZE;
        if (cells[j] === PULLEY) {
          if (nu - u >= 2) belts.push({ a: i, b: j, span: nu - u, active: false });
          break;
        }
      }
      for (let nv = v + 1; nv < SIZE; nv++) {
        const j = u + nv * SIZE;
        if (cells[j] === PULLEY) {
          if (nv - v >= 2) belts.push({ a: i, b: j, span: nv - v, active: false });
          break;
        }
      }
    }
  }
  return belts;
}

export function previewPulleyTargets(cells: number[], index: number): number[] {
  const u = index % SIZE, v = Math.floor(index / SIZE);
  const hits: number[] = [];
  for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let step = 1; step < SIZE; step++) {
      const nu = u + du * step, nv = v + dv * step;
      if (nu < 0 || nv < 0 || nu >= SIZE || nv >= SIZE) break;
      const j = nu + nv * SIZE;
      if (cells[j] === PULLEY) {
        if (step >= 2) hits.push(j);
        break;
      }
    }
  }
  return hits;
}

export function thermalInfo(heat: number, cap: number): { mult: number; state: ThermalState; ratio: number } {
  const ratio = cap > 0 ? heat / cap : 0;
  if (ratio <= 0.6) return { mult: 1, state: 'cool', ratio };
  if (ratio <= 1.0) return { mult: 1 + 0.25 * ((ratio - 0.6) / 0.4), state: 'hot', ratio };
  return { mult: Math.max(0.08, 1.25 / (1 + 2.5 * Math.pow(ratio - 1, 1.3))), state: 'overheat', ratio };
}

function transmission(cells: number[], levels: number[]): Network {
  const count = cells.length;
  const distance = Array<number>(count).fill(-1);
  const active = Array<boolean>(count).fill(false);
  const oiled = Array<boolean>(count).fill(false);
  const energized = Array<boolean>(count).fill(false);
  const boost = Array<number>(count).fill(1);
  const pistonBoost = Array<number>(count).fill(0);
  const coilCount = Array<number>(count).fill(0);

  const toolPower = 1 + 0.12 * (levels[5] ?? 0);
  const coolPower = 1 + 0.15 * (levels[4] ?? 0);
  const heatCap = 40 + 18 * (levels[4] ?? 0);

  const belts = findBelts(cells);
  const beltAdj: number[][] = Array.from({ length: count }, () => []);
  for (const b of belts) {
    beltAdj[b.a].push(b.b);
    beltAdj[b.b].push(b.a);
  }

  // BFS from DRIVE through orthogonally meshing conductive parts and belts.
  distance[DRIVE] = 0;
  const queue = [DRIVE];
  for (const i of queue) {
    for (const j of neighbors(i)) {
      if (distance[j] !== -1) continue;
      if (j !== INLET && !isConductive(cells[j])) continue;
      distance[j] = distance[i] + 1;
      queue.push(j);
    }
    for (const j of beltAdj[i]) {
      if (distance[j] !== -1) continue;
      distance[j] = distance[i] + 1;
      queue.push(j);
    }
  }

  const linked = distance[INLET] !== -1;

  // Mark active belts & count powered connections per conductive cell.
  let beltBonus = 0;
  for (const b of belts) {
    if (distance[b.a] >= 0 && distance[b.b] >= 0) {
      b.active = true;
      beltBonus += b.span * 0.06 * toolPower;
    }
  }

  let value = 0;
  let loops = 0;
  let hasTools = false;
  let rawHeat = 0;
  let cooling = 0;
  let activePistons = 0;
  let activeCoils = 0;
  let engagedBoxes = 0;
  let ratioMult = 1;
  let pistonFlatTorque = 0;
  const activeCoilIds: number[] = [];

  // First pass: total board value, loops, engaged gearboxes, pistons, and coils.
  for (let i = 0; i < count; i++) {
    const id = cells[i];
    if (id === EMPTY || !items[id]) continue;
    value += items[id].price;
    if (isTool(id)) hasTools = true;

    if (isConductive(id) && distance[i] >= 0) {
      active[i] = true;
      if (id === GEARBOX) {
        let links = 0;
        for (const j of neighbors(i)) {
          if (distance[j] >= 0 && (terminal(j) || isConductive(cells[j]))) links++;
        }
        if (links >= 2) {
          engagedBoxes++;
          rawHeat += items[GEARBOX].heat;
        } else {
          active[i] = false; // Dead-end gearbox: still conducts, no overdrive ratio.
        }
      }
      if (i % SIZE < SIZE - 1 && i < DRIVE) {
        if ([i, i + 1, i + SIZE, i + SIZE + 1].every(k => isConductive(cells[k]) && distance[k] >= 0)) {
          loops++;
        }
      }
    } else if (id === PISTON) {
      let hit = false;
      for (const j of neighbors(i)) {
        if (!terminal(j) && isConductive(cells[j]) && distance[j] >= 0) {
          pistonBoost[j] += 0.6 * toolPower;
          hit = true;
        }
      }
      if (hit) {
        active[i] = true;
        activePistons++;
        pistonFlatTorque += items[PISTON].torque * toolPower;
        rawHeat += items[PISTON].heat;
      }
    } else if (id === COIL) {
      let hit = false;
      for (const j of diamondRange(i, 2)) {
        if (!terminal(j) && isConductive(cells[j]) && distance[j] >= 0) {
          coilCount[j]++;
          energized[j] = true;
          hit = true;
        }
      }
      if (hit) {
        active[i] = true;
        activeCoils++;
        activeCoilIds.push(i);
        rawHeat += items[COIL].heat;
      }
    }
  }

  // Compound Step-Up Gearbox ratio (softens past 4 stages) + friction heat between touching boxes.
  if (engagedBoxes > 0) {
    const stages = engagedBoxes <= 4 ? engagedBoxes : 4 + Math.sqrt(engagedBoxes - 4) * 1.15;
    ratioMult = Math.pow(1 + 0.18 * toolPower, stages);
    for (let i = 0; i < count; i++) {
      if (cells[i] !== GEARBOX || !active[i]) continue;
      if (i % SIZE < SIZE - 1 && cells[i + 1] === GEARBOX && active[i + 1]) rawHeat += 6;
      if (i < DRIVE && cells[i + SIZE] === GEARBOX && active[i + SIZE]) rawHeat += 6;
    }
  }

  // Second pass: Oil Drippers (see active hot tools and powered gears).
  for (let i = 0; i < count; i++) {
    if (cells[i] !== OILER) continue;
    let useful = false;
    for (const j of around3x3(i)) {
      if (!terminal(j) && isConductive(cells[j]) && distance[j] >= 0) {
        oiled[j] = true;
        useful = true;
      } else if (isHotTool(cells[j]) && active[j]) {
        useful = true;
      }
    }
    if (useful) {
      active[i] = true;
      let adjHot = 0;
      for (const j of neighbors(i)) {
        if (isHotTool(cells[j]) && active[j]) adjHot++;
      }
      cooling += (10 + 4 * adjHot) * coolPower;
    }
  }

  // Arc Coil resonance pairs (Manhattan distance <= 3).
  const resonances: ArcLink[] = [];
  let resonanceBonus = 0;
  for (let a = 0; a < activeCoilIds.length; a++) {
    for (let b = a + 1; b < activeCoilIds.length; b++) {
      const i = activeCoilIds[a], j = activeCoilIds[b];
      if (manhattan(i, j) <= 3) {
        resonances.push({ a: i, b: j });
        resonanceBonus += 0.25 * toolPower;
      }
    }
  }

  // Sum boosted torque across all powered conductive non-terminal cells.
  let torque = pistonFlatTorque;
  let oiledCount = 0;
  for (let i = 0; i < count; i++) {
    const id = cells[i];
    if (terminal(i) || distance[i] < 0 || !isConductive(id)) continue;
    const oilMult = oiled[i] ? 1 + 0.35 * toolPower : 1;
    if (oiled[i]) oiledCount++;
    const mult = (1 + pistonBoost[i]) * oilMult * (1 + coilCount[i] * 0.5 * toolPower);
    boost[i] = mult;
    torque += items[id].torque * mult;
  }

  const oilSpeedBonus = oiledCount * 0.02 * toolPower;
  const heat = Math.max(0, rawHeat - cooling);
  const { mult: thermalMult } = thermalInfo(heat, heatCap);
  const speedMult = ratioMult * (1 + beltBonus) * (1 + oilSpeedBonus) * (1 + resonanceBonus) * thermalMult;

  return {
    distance, linked, torque, loops, value, belts, resonances,
    active, oiled, energized, boost, rawHeat, cooling, heat, heatCap,
    ratioMult, beltBonus, oilSpeedBonus, resonanceBonus, speedMult,
    activePistons, activeCoils, engagedBoxes, oiledCount, hasTools,
  };
}

// Shortest connection in *missing* conductive pieces. Respects existing belt
// links and prefers empty sockets over replacing placed support tools.
function suggestedRoute(cells: number[]) {
  const cost = cells.map(() => Infinity), prev = cells.map(() => -1);
  cost[DRIVE] = 0;
  const belts = findBelts(cells);
  const beltAdj: number[][] = Array.from({ length: cells.length }, () => []);
  for (const b of belts) {
    beltAdj[b.a].push(b.b);
    beltAdj[b.b].push(b.a);
  }
  const open = new Set(cells.map((_, i) => i));
  while (open.size) {
    let i = -1;
    for (const j of open) if (i === -1 || cost[j] < cost[i]) i = j;
    if (i === INLET) break;
    open.delete(i);
    for (const j of neighbors(i)) {
      const offset = Math.abs(j % SIZE + Math.floor(j / SIZE) - SIZE + 1);
      const id = cells[j];
      const tileCost = j === INLET || isConductive(id) ? 0 : id === EMPTY ? 1000 : 1600;
      const step = cost[i] + tileCost + 1 + offset;
      if (step < cost[j]) {
        prev[j] = i;
        cost[j] = step;
      }
    }
    for (const j of beltAdj[i]) {
      const step = cost[i] + 1;
      if (step < cost[j]) {
        prev[j] = i;
        cost[j] = step;
      }
    }
  }
  const path: number[] = [];
  for (let k = INLET; k !== -1; k = prev[k]) path.push(k);
  return path.reverse();
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

export class Game {
  cells: number[] = Array(SIZE * SIZE).fill(EMPTY);
  levels = upgrades.map(() => 0);
  network: Network = transmission(this.cells, this.levels);
  cash = 150;
  record = 0;
  prefs = { sound: true, effects: true, motion: true };
  panel: Panel | null = null;
  tab: Tab = 'gears';
  selected = 0;
  elapsed = 0;
  running = false;
  rpm = 0;
  liveHeat = 0;
  surgeCharge = 0;
  surgeLeft = 0;
  towerAngle = 0;
  driveAngle = 0;
  earnings = 0;
  notice = '';
  guide: number[] = [];
  private noticeLeft = 0;
  private pulse = 0;
  private lastIncome = 0;
  onChange = () => {};
  onCue: (cue: Cue, index: number, amount: number) => void = () => {};

  private baseRpm() {
    if (!this.network.linked) return 0;
    const base = 0.02 * this.network.torque * (1 + 0.35 * this.levels[0]);
    const speed = base * (1 + this.network.loops * this.levels[2] * 0.01);
    return speed < 12 ? speed : 12 + 26 * Math.log1p((speed - 12) / 26);
  }

  targetAt(heat: number) {
    if (!this.network.linked) return 0;
    const { ratioMult, beltBonus, oilSpeedBonus, resonanceBonus, heatCap } = this.network;
    const { mult: thermal } = thermalInfo(heat, heatCap);
    return this.baseRpm() * ratioMult * (1 + beltBonus) * (1 + oilSpeedBonus) * (1 + resonanceBonus) * thermal;
  }

  get target() {
    return this.targetAt(this.network.heat);
  }

  get thermal() {
    return thermalInfo(this.running ? this.liveHeat : this.network.heat, this.network.heatCap);
  }

  get continuous() { return this.levels[3] === 1; }
  get coinsPerRpm() { return 50 * (1 + this.levels[1] * 0.25); }
  get income() { return this.rpm * this.coinsPerRpm; }
  get goal() { return goals.find(([rpm]) => rpm > this.record); }
  get surging() { return this.surgeLeft > 0; }
  get surgeReady() { return this.running && this.surgeLeft <= 0 && this.surgeCharge >= 1; }

  show(text: string, duration = 2.3) {
    this.notice = text;
    this.noticeLeft = text || this.guide.length ? duration : 0;
    this.onChange();
  }

  open(panel: Panel | null) {
    this.panel = panel;
    this.onCue('click', -1, 0);
    this.onChange();
  }

  setTab(tab: Tab) {
    if (this.tab === tab) return;
    this.tab = tab;
    this.onCue('click', -1, 0);
    this.onChange();
  }

  choose(tool: number) {
    if (tool !== SELL && !items[tool]) return;
    this.selected = tool;
    if (isGear(tool)) this.tab = 'gears';
    else if (isTool(tool)) this.tab = 'tools';
    this.onCue('click', -1, 0);
    this.show('');
  }

  guidePath(warning = false) {
    this.guide = suggestedRoute(this.cells);
    this.onCue(warning ? 'warning' : 'click', -1, 0);
    this.show('Click or drag along the marked sockets', 7);
  }

  priceAt(index: number, tool = this.selected) {
    if (!Number.isInteger(index) || index < 0 || index >= this.cells.length) return 0;
    if (tool !== SELL && !items[tool]) return 0;
    const old = this.cells[index];
    return (tool === SELL ? 0 : items[tool].price) - (old === EMPTY || !items[old] ? 0 : items[old].price);
  }

  build(index: number, tool = this.selected, drag = false) {
    if (this.panel || !Number.isInteger(index) || index < 0 || index >= this.cells.length) return;
    if (tool !== SELL && !items[tool]) return;
    if (terminal(index)) {
      if (!drag && !this.network.linked) this.guidePath();
      return;
    }
    const old = this.cells[index];
    if (old === tool) return;
    if (drag && tool !== SELL) {
      // Support tools are placed intentionally with single clicks.
      if (!isConductive(tool)) return;
      // Drag-painting only fills empty sockets or upgrades a gear to a higher gear.
      if (old !== EMPTY && !(isGear(old) && isGear(tool) && tool > old)) return;
    }
    const cost = this.priceAt(index, tool);
    if (cost > this.cash) {
      if (!this.notice.startsWith('Not enough')) this.onCue('warning', -1, 0);
      this.show(this.network.value ? 'Not enough coins. Remove parts for a refund.' : 'Not enough coins. Try an iron gear.');
      return;
    }
    const linked = this.network.linked;
    this.cells[index] = tool;
    this.cash -= cost;
    this.network = transmission(this.cells, this.levels);
    this.notice = '';
    const cue: Cue = tool === SELL ? 'remove' : isTool(tool) ? 'tool' : 'place';
    this.onCue(cue, index, -cost);
    if (!linked && this.network.linked) {
      this.guide = [];
      this.onCue('link', INLET, 0);
    } else if (linked && !this.network.linked && this.running) {
      this.stop();
      this.show('Connection broken. Spin stopped.');
    } else if (this.guide.length) {
      this.guide = suggestedRoute(this.cells);
    }
    this.save();
    this.onChange();
  }

  price(id: number) {
    return Math.round(upgrades[id].cost * upgrades[id].scale ** this.levels[id]);
  }

  canBuy(id: number) {
    if (!Number.isInteger(id) || id < 0 || id >= upgrades.length) return false;
    const price = this.price(id);
    // A permanent upgrade must never spend the coins needed to rebuild a path.
    return this.levels[id] < upgrades[id].max && price <= this.cash && this.cash + this.network.value - price >= RESERVE;
  }

  buy(id: number) {
    if (!this.canBuy(id)) return;
    this.cash -= this.price(id);
    this.levels[id]++;
    this.network = transmission(this.cells, this.levels);
    this.onCue('upgrade', -1, 0);
    this.save();
    this.onChange();
  }

  spin() {
    if (this.panel) return;
    if (this.running) return this.stop();
    if (!this.network.linked) return this.guidePath(true);
    this.running = true;
    this.elapsed = this.earnings = this.lastIncome = this.pulse = 0;
    this.surgeLeft = 0;
    this.surgeCharge = 0;
    this.notice = '';
    this.onCue('start', DRIVE, 0);
    this.onChange();
  }

  triggerSurge() {
    if (this.panel || !this.surgeReady) return;
    this.surgeLeft = SURGE_DURATION;
    this.surgeCharge = 0;
    this.onCue('surge', INLET, 0);
    this.show('Overdrive surge! x1.75 RPM', 2.2);
  }

  private stop() {
    this.running = false;
    this.rpm = 0;
    this.surgeLeft = 0;
    this.surgeCharge = 0;
    this.onCue('finish', INLET, this.earnings);
    if (this.earnings >= 1) this.show(`Spin complete! +${money(this.earnings)} coins`);
    this.save();
    this.onChange();
  }

  tick(dt: number) {
    if (this.panel) return;
    if (this.noticeLeft > 0 && (this.noticeLeft -= dt) <= 0) {
      this.guide = [];
      this.notice = '';
      this.onChange();
    }
    if (!this.running) {
      if (this.liveHeat > 0) {
        this.liveHeat = Math.max(0, this.liveHeat - dt * Math.max(12, this.liveHeat * 0.8));
      }
      return;
    }
    const second = Math.floor(this.elapsed);
    this.elapsed += dt;

    // Smoothly ramp live heat toward the board's steady-state heat.
    const heatRate = this.network.heat > this.liveHeat ? 1.4 : 2.2;
    this.liveHeat += (this.network.heat - this.liveHeat) * Math.min(1, dt * heatRate);

    // Charge or drain the active Overdrive Surge.
    if (this.surgeLeft > 0) {
      this.surgeLeft = Math.max(0, this.surgeLeft - dt);
    } else if (this.surgeCharge < 1) {
      const rate = 0.14 + 0.025 * this.network.activePistons + 0.035 * this.network.activeCoils;
      this.surgeCharge = Math.min(1, this.surgeCharge + dt * rate);
    }

    const ramp = Math.min(smooth(this.elapsed / 1.25), this.continuous ? 1 : smooth((CYCLE - this.elapsed) / 0.95));
    const surge = this.surgeLeft > 0 ? SURGE_MULT : 1;
    this.rpm = this.targetAt(this.liveHeat) * ramp * surge;

    // Keep rendered angular step readable at extreme RPM so teeth don't strobe backward.
    const visualRpm = this.rpm < 120 ? this.rpm : 120 + 48 * Math.log1p((this.rpm - 120) / 48);
    this.towerAngle += visualRpm * dt * Math.PI / 30;
    this.driveAngle += (1.7 + Math.sqrt(Math.min(this.rpm, 320)) * 0.59) * dt * ramp * (this.surgeLeft > 0 ? 1.25 : 1);

    this.earnings += this.income * dt;
    this.cash += this.income * dt;
    if (this.rpm > this.record) {
      let reward = 0;
      for (const [target, bonus] of goals) {
        if (target > this.record && this.rpm >= target) reward += bonus;
      }
      this.record = this.rpm;
      if (reward) {
        this.cash += reward;
        this.onCue('milestone', INLET, reward);
        this.show(`Speed goal! +${money(reward)} coins`, 2.8);
      }
    }
    if (Math.floor(this.elapsed) !== second) {
      this.onCue('income', INLET, Math.floor(this.earnings) - this.lastIncome);
      this.lastIncome = Math.floor(this.earnings);
      this.save();
    }
    if (!this.continuous && this.elapsed >= CYCLE) return this.stop();
    this.pulse += dt;
    if (this.pulse >= 0.07) {
      this.pulse = 0;
      this.onChange();
    }
  }

  toggle(key: Pref) {
    if (!(key in this.prefs)) return;
    this.prefs[key] = !this.prefs[key];
    this.onCue('click', -1, 0);
    this.save();
    this.onChange();
  }

  reset() {
    Object.assign(this, new Game(), { prefs: this.prefs, onChange: this.onChange, onCue: this.onCue });
    this.save();
    this.onChange();
  }

  save() {
    const { cells, cash, levels, record, prefs, towerAngle, driveAngle } = this;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ cells, cash, levels, record, prefs, towerAngle, driveAngle }));
    } catch { /* Storage is optional in private browsing. */ }
  }

  static load() {
    const game = new Game();
    game.prefs.motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!data || !Array.isArray(data.cells) || data.cells.length !== SIZE * SIZE || !finite(data.cash)) return game;
      game.cells = data.cells.map((v: number, i: number) => !terminal(i) && Number.isInteger(v) && items[v] ? v : EMPTY);
      game.levels = upgrades.map(({ max }, i) => {
        const n = data.levels?.[i];
        return Number.isInteger(n) && n >= 0 && n <= max ? n : 0;
      });
      game.network = transmission(game.cells, game.levels);
      game.cash = Math.max(data.cash, RESERVE - game.network.value);
      for (const key of ['record', 'towerAngle', 'driveAngle'] as const) if (finite(data[key])) game[key] = data[key];
      for (const key of ['sound', 'effects', 'motion'] as const) {
        if (typeof data.prefs?.[key] === 'boolean') game.prefs[key] = data.prefs[key];
      }
    } catch { /* Ignore corrupt or unavailable saves. */ }
    return game;
  }
}
