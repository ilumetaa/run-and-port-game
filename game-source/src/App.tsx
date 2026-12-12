import { useEffect, useRef } from 'react';
import {
  CYCLE, Game, RESERVE, SELL, SURGE_DURATION, SURGE_MULT, UPGRADE_ORDER,
  gears, items, money, rpmText, tools, upgrades, type Panel, type Pref,
} from './game';
import { useFoundry } from './useFoundry';

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <img src={`./sprites/${name}.png`} alt="" draggable={false} className={`sprite ${className}`} />;
}

function Rivets() {
  return <span aria-hidden className="rivets"><i /><i /><i /><i /></span>;
}

function shortPrice(price: number) {
  if (price < 1000) return String(price);
  return price % 1000 === 0 ? `${price / 1000}K` : `${(price / 1000).toFixed(1)}K`;
}

function Objective({ game }: { game: Game }) {
  const { notice, network, goal, running } = game;
  if (notice) return notice;
  if (!network.linked) return <>Connect the <em>drive gear</em> to the tower</>;
  if (!running) return <>Press <em>SPIN</em> to reach <em>{rpmText(game.target)} RPM</em></>;
  if (!goal) return <>All speed goals complete!</>;
  return <>Reach <em>{goal[0]} RPM</em> <span className="reward inline-flex items-center"><Icon name="bit" />+{money(goal[1])}</span></>;
}

function Telemetry({ game }: { game: Game }) {
  const { network, running, liveHeat, surging } = game;
  const shownHeat = running ? liveHeat : network.heat;
  const showHeat = network.rawHeat > 0 || liveHeat > 0.5;
  const { state, mult, ratio } = game.thermal;
  const liveMult = network.ratioMult * (1 + network.beltBonus) * (1 + network.oilSpeedBonus) * (1 + network.resonanceBonus) * mult;
  const totalMult = liveMult * (surging ? SURGE_MULT : 1);
  const showMult = network.linked && (Math.abs(totalMult - 1) > 0.005 || surging);
  if (!showHeat && !showMult) return null;
  const fill = Math.min(1, ratio);
  const thermalLabel = state === 'overheat'
    ? `OVERHEAT x${mult.toFixed(2)}`
    : state === 'hot'
      ? `HOT +${Math.round((mult - 1) * 100)}%`
      : `${Math.round(shownHeat)}/${network.heatCap}`;
  return (
    <div className="telemetry flex items-center">
      {showMult && (
        <span className={`chip panel ${surging ? 'surging' : ''}`}>
          x{totalMult.toFixed(2)} SPD
        </span>
      )}
      {showHeat && (
        <span className={`heat-chip panel flex items-center ${state}`}>
          <Icon name="flame" />
          <span className="heat-track">
            <i className="heat-sweet" />
            <i className="heat-fill" style={{ transform: `scaleX(${fill})` }} />
          </span>
          <span className="heat-label">{thermalLabel}</span>
        </span>
      )}
    </div>
  );
}

function Readout({ game }: { game: Game }) {
  const rawAngle = -104 + 205 * Math.log1p(game.rpm * 6) / Math.log(15000);
  const angle = Math.max(-104, Math.min(104, rawAngle));
  const rate = game.income < 1000 ? Math.round(game.income) : money(game.income);
  return (
    <div className="readout absolute pointer-events-none">
      <div className={`meter-bar panel flex items-center ${game.cash >= 1000 || game.income >= 1000 ? 'wide' : ''}`}>
        <Rivets />
        <div className="balance flex items-center" aria-label={`${Math.floor(game.cash)} coins`}>
          <Icon name="coin" />
          <span className="count">{money(game.cash)}</span>
          <span className="rate">+{rate}/s</span>
        </div>
        <div className="separator" />
        <div className="speed flex items-center">
          <span className="gauge relative">
            <Icon name="meter" />
            <i style={{ transform: `rotate(${angle}deg)` }} />
          </span>
          <span className="count">{rpmText(game.rpm)}</span>
          <span className="rpm">RPM</span>
        </div>
      </div>
      <div className="objective flex items-center" role="status">
        <Icon name="rank" />
        <span><Objective game={game} /></span>
      </div>
      <Telemetry game={game} />
    </div>
  );
}

function UtilityButtons({ game }: { game: Game }) {
  return (
    <nav className="utilities absolute flex" aria-label="Game controls">
      <button className="panel square" aria-label="How to play" title="How to play (?)" onClick={() => game.open('help')}>
        <Icon name="help" />
      </button>
      <button className="panel square" aria-label={game.prefs.sound ? 'Mute sound' : 'Enable sound'}
        title={game.prefs.sound ? 'Mute sound (M)' : 'Enable sound (M)'} onClick={() => game.toggle('sound')}>
        <Icon name={game.prefs.sound ? 'sound' : 'mute'} />
      </button>
      <button className="panel square" aria-label="Settings" title="Settings (Esc)" onClick={() => game.open('settings')}>
        <Icon name="options" />
      </button>
    </nav>
  );
}

function Tool({ game, id }: { game: Game; id: number }) {
  const eraser = id === SELL;
  const item = eraser ? null : items[id];
  const hotkey = eraser ? 'X' : id === 9 ? '0' : String(id + 1);
  const description = eraser
    ? 'Remove part, full refund'
    : `${item!.name}, ${item!.price} coins, ${item!.detail}`;
  function choose() {
    game.choose(id);
    if (window.matchMedia('(hover: none)').matches) {
      game.show(eraser ? 'Tap a part for a full refund' : `${item!.name}: ${item!.short}`, 2);
    }
  }
  return (
    <div className={`slot-holder relative ${eraser ? 'eraser' : item!.kind}`}>
      <button className="slot flex flex-col items-center justify-end" aria-label={description}
        aria-pressed={game.selected === id} onClick={choose}>
        <span className="hotkey">{hotkey}</span>
        {!eraser && item!.kind === 'tool' && (
          <span className={`tag ${item!.conducts ? 'link' : 'aura'}`} aria-hidden />
        )}
        <Icon name={eraser ? 'remove' : item!.icon} className="equipment" />
        <span className="price flex items-center justify-center">
          {eraser ? 'Remove' : <><Icon name="bit" />{shortPrice(item!.price)}</>}
        </span>
      </button>
      <div className={`tooltip panel pointer-events-none absolute ${item?.kind === 'tool' ? 'wide-tip' : ''}`} aria-hidden>
        <div>{eraser ? 'Remove part' : item!.name}</div>
        <small>{eraser ? 'Full coin refund' : item!.short}</small>
        {item?.kind === 'tool' && <p className="tip-detail">{item.detail}</p>}
      </div>
    </div>
  );
}

function SurgeButton({ game }: { game: Game }) {
  if (!game.running) return null;
  const { surging, surgeReady, surgeCharge, surgeLeft } = game;
  const fill = surging ? surgeLeft / SURGE_DURATION : surgeCharge;
  const cls = surging ? 'active' : surgeReady ? 'ready' : 'charging';
  return (
    <button className={`surge panel flex items-center justify-center ${cls}`}
      disabled={!surgeReady}
      title="Overdrive surge: x1.75 RPM (F)"
      aria-label={surging ? 'Overdrive surge active' : surgeReady ? 'Activate overdrive surge' : `Surge charging ${Math.floor(surgeCharge * 100)}%`}
      onClick={() => game.triggerSurge()}>
      <i className="surge-fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, fill))})` }} />
      <Icon name="bolt" />
      <span>{surging ? `x${SURGE_MULT} SURGE` : surgeReady ? 'SURGE [F]' : `SURGE ${Math.floor(surgeCharge * 100)}%`}</span>
    </button>
  );
}

function Toolbar({ game }: { game: Game }) {
  const { running, network, elapsed, continuous, tab } = game;
  const status = running ? 'active' : network.linked ? 'ready' : '';
  const list = tab === 'gears' ? gears : tools;
  return (
    <div className="controls absolute flex items-end justify-center">
      <button className="panel upgrades control flex flex-col items-center justify-center" title="Upgrades (U)" onClick={() => game.open('upgrades')}>
        <Rivets />
        <Icon name="upgrade" />
        <span>Upgrades</span>
      </button>
      <div className="rack-wrap relative flex flex-col">
        <div className="tabs flex" role="tablist" aria-label="Part category">
          <button role="tab" aria-selected={tab === 'gears'} className={`tab ${tab === 'gears' ? 'on' : ''}`}
            title="Gears (Q to swap)" onClick={() => game.setTab('gears')}>
            Gears
          </button>
          <button role="tab" aria-selected={tab === 'tools'} className={`tab tools-tab ${tab === 'tools' ? 'on' : ''}`}
            title="Plate tools (Q to swap)" onClick={() => game.setTab('tools')}>
            Tools
          </button>
        </div>
        <div className="rack panel flex items-center" role="group" aria-label="Gear shop and tools">
          {list.map(item => <Tool key={item.id} game={game} id={item.id} />)}
          <Tool game={game} id={SELL} />
        </div>
      </div>
      <SurgeButton game={game} />
      <button className={`spin control panel flex items-center justify-center ${status}`}
        title={running ? 'Stop spinning (Space)' : 'Start spinning (Space)'} onClick={() => game.spin()}>
        <Rivets />
        {running ? <i className="stop-icon" /> : <Icon name="arrow" />}
        <span>{running ? 'STOP' : 'SPIN'}</span>
        {running && !continuous && <i className="timer"><i style={{ transform: `scaleX(${Math.max(0, 1 - elapsed / CYCLE)})` }} /></i>}
      </button>
    </div>
  );
}

function Upgrades({ game }: { game: Game }) {
  const { network } = game;
  return (
    <>
      <div className="workshop-summary flex items-center justify-between">
        <span>
          Top speed: <em>{rpmText(game.target)} RPM</em>
          {network.linked && Math.abs(network.speedMult - 1) > 0.005 && (
            <span className="summary-mult"> (x{network.speedMult.toFixed(2)})</span>
          )}
        </span>
        <span className="flex items-center gap-2"><Icon name="coin" />{money(game.cash)}</span>
      </div>
      {UPGRADE_ORDER.map(i => {
        const u = upgrades[i];
        const level = game.levels[i], full = level >= u.max;
        const cost = game.price(i);
        return (
          <div key={u.name} className="upgrade-row flex items-center">
            <Icon key={level} name={u.icon} />
            <div className="grow">
              <h3>{u.name} <span>{u.max > 1 ? `${level}/${u.max}` : ''}</span></h3>
              <p>
                {full && i === 3 ? 'Continuous spin is active.' : u.description}
                {i === 2 && ` (${network.loops} active)`}
                {i === 4 && ` (cap ${network.heatCap})`}
                {i === 5 && level > 0 && ` (+${level * 12}%)`}
              </p>
            </div>
            <button className="buy panel flex items-center justify-center" disabled={!game.canBuy(i)}
              aria-label={full ? `${u.name} complete` : `Buy ${u.name} for ${cost} coins`}
              onClick={() => game.buy(i)}>
              {full ? 'Max' : <><Icon name="bit" />{money(cost)}</>}
            </button>
          </div>
        );
      })}
      <div className="workshop-note text-center">
        {network.linked
          ? `${Math.round(network.torque).toLocaleString('en-US')} torque · Heat ${Math.round(network.heat)}/${network.heatCap} · ${game.coinsPerRpm} coins/s per RPM.`
          : `Reserved for your gear train: ${RESERVE} coins in cash or parts.`}
      </div>
    </>
  );
}

function Help({ game }: { game: Game }) {
  return (
    <div className="manual">
      <section className="flex">
        <Icon name="gear1" />
        <div><h3>Connect the gears</h3><p>Select a gear, then click or drag across the slate from the gold drive to the orange inlet. Use tiles that share an edge, not just a corner.</p></div>
      </section>
      <section className="flex">
        <Icon name="tool3" />
        <div><h3>Place plate tools</h3><p>Switch to the <em>Tools</em> tab for machines that push RPM far higher. <em>Pistons</em>, <em>Oilers</em>, and <em>Arc Coils</em> boost nearby gears. <em>Belt Pulleys</em> link across rows or columns. <em>Step-up Boxes</em> multiply RPM when bridged by 2+ powered neighbors.</p></div>
      </section>
      <section className="flex">
        <Icon name="flame" />
        <div><h3>Heat &amp; Surge</h3><p>Running at <em>60–100% heat</em> superheats the rig for up to +25% RPM; over 100% throttles it, so add <em>Oil Drippers</em> or <em>Radiator fins</em>. While spinning, charge builds for a <em>SURGE</em> burst (x{SURGE_MULT} RPM).</p></div>
      </section>
      <section className="flex">
        <Icon name="upgrade" />
        <div><h3>Rebuild and upgrade</h3><p>{game.continuous ? 'Your flywheel keeps spinning until you stop it.' : 'Each spin lasts 12 seconds.'} Replace parts by paying the difference, or right-click / Remove for a full refund.</p></div>
      </section>
      <p className="keys">1-5 Gears &nbsp; 6-0 Tools &nbsp; Q Tab &nbsp; X Remove &nbsp; Space Spin &nbsp; F Surge</p>
      <button className="panel action w-full" onClick={() => { game.open(null); if (!game.network.linked) game.guidePath(); }}>
        {game.network.linked ? 'Back to the forge' : 'Show a path'}
      </button>
    </div>
  );
}

const settings: [Pref, string][] = [['sound', 'Sound effects'], ['effects', 'Sparks and particles'], ['motion', 'Extra motion']];

function Settings({ game }: { game: Game }) {
  return (
    <div className="settings">
      {settings.map(([id, label]) => (
        <button key={id} className="toggle flex w-full items-center justify-between" role="switch" aria-checked={game.prefs[id]}
          onClick={() => game.toggle(id)}>{label}<span>{game.prefs[id] ? 'On' : 'Off'}</span></button>
      ))}
      <div className="save-details text-center">
        <p>Best speed: <em>{rpmText(game.record)} RPM</em></p>
        <p>Progress saves automatically on this device.</p>
      </div>
      <button className="panel action w-full" onClick={() => game.open(null)}>Resume</button>
      <button className="delete-save block mx-auto" onClick={() => game.open('reset')}>Reset progress</button>
    </div>
  );
}

const titles: Record<Panel, string> = { settings: 'Settings', upgrades: 'Upgrades', help: 'How to play', reset: 'Reset progress?' };

function GameDialog({ game, panel }: { game: Game; panel: Panel }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const close = () => game.open(panel === 'reset' ? 'settings' : null);
  return (
    <dialog ref={dialog} aria-labelledby="dialog-title" className={`dialog panel ${panel}`}
      onCancel={e => { e.preventDefault(); close(); }} onClick={e => {
        const bounds = e.currentTarget.getBoundingClientRect();
        if (e.target === e.currentTarget && (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom)) close();
      }}>
      <header className="flex items-center justify-between">
        <h2 id="dialog-title">{titles[panel]}</h2>
        <button aria-label="Close" className="panel square" onClick={close}><Icon name="cross" /></button>
      </header>
      {panel === 'upgrades' && <Upgrades game={game} />}
      {panel === 'help' && <Help game={game} />}
      {panel === 'settings' && <Settings game={game} />}
      {panel === 'reset' && <div className="confirmation">
        <p>This will erase every gear, tool, coin, upgrade and speed record. It cannot be undone.</p>
        <div className="flex gap-3">
          <button className="action panel grow" onClick={close}>Cancel</button>
          <button className="action danger panel grow" onClick={() => game.reset()}>Reset game</button>
        </div>
      </div>}
    </dialog>
  );
}

export default function App() {
  const { game, canvas } = useFoundry();
  return (
    <main className={`game isolate relative w-full overflow-hidden select-none ${game.prefs.motion ? '' : 'still'}`}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" tabIndex={0}
        aria-label="Gearspire. Seven by seven workbench. Place gears and tools between the left drive and right inlet. Arrow keys select a tile. Enter places, Delete removes, Space spins, F triggers surge." />
      <Readout game={game} />
      <UtilityButtons game={game} />
      <Toolbar game={game} />
      {game.panel && <GameDialog game={game} panel={game.panel} />}
    </main>
  );
}
