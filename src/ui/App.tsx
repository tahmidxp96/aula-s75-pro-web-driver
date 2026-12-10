import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { onWakeWait } from '../core/wake';
import { setUploader } from '../uploader';
import { uploadScreen } from '../core/screen';
import { screenImage } from '../protocol/s75pro/screen';
import { StatusPills } from './StatusPills';
import { BuildInfo, VersionTag } from './BuildInfo';
import { hidSupported, toConnected, withScreen, requestAnyDevice, requestKeyboard, restoreKeyboard, type Connected } from '../core/hid';
import { MockTransport } from '../transport/mock';
import type { LogEntry, Transport, TransportKind } from '../transport/types';
import { toHex } from '../util/hex';
import { Actions } from './Actions';
import { Console } from './Console';
import { DeviceInfo } from './DeviceInfo';
import { Board3D } from './Board3D';
import { PageArt } from './PageArt';
import { keyLight } from './keyLight';
import { Log } from './Log';
import { onDraftsChange, unsentTabs } from '../core/drafts';
import { LockDarkCard } from './LockDarkCard';
import { getLockDark, lockPermissionGranted, onLockDarkChange, watchLock } from './lockDark';
import { Platform, PlatformHelp } from './Platform';
import { getOS } from '../core/platform';
import { Icon } from './icons';
import { REPO } from './BuildInfo';
import { PageTips, Tip, TipsToggle } from './tips';
import { useInstall, useUpdate } from './install';
import { lazyPage } from './lazy';
import { onPwaChange, tabFromUrl, takeWantedTab } from '../core/pwa';
import { askToRelease, claimKeyboard, onReleaseRequest, releaseKeyboard } from '../core/single';
import { Permissions } from './Permissions';
import { SupportButton } from './Support';

// The Screen page carries the GIF pipeline and 138 animations; load it only when opened.
const Screen = lazyPage(() => import('./Screen').then((m) => m.Screen));
// The other pages load on their own too, so the first screen only waits for the app shell.
// Most need a connected keyboard; all are fetched once the page is idle (see preloadPages),
// so by the time someone connects or switches tabs they open with no loading step.
const LightingPage = lazyPage(() => import('./LightingPage').then((m) => m.LightingPage));
const Keymap = lazyPage(() => import('./Keymap').then((m) => m.Keymap));
const Macros = lazyPage(() => import('./Macros').then((m) => m.Macros));
const Settings = lazyPage(() => import('./Settings').then((m) => m.Settings));
const Backup = lazyPage(() => import('./Backup').then((m) => m.Backup));
const Diagnostics = lazyPage(() => import('./Diagnostics').then((m) => m.Diagnostics));
const Guide = lazyPage(() => import('./Guide').then((m) => m.Guide));
/** Fetch every page's code in the background, one after another, so the first screen isn't slowed. */
export async function preloadPages() {
  for (const p of [LightingPage, Keymap, Macros, Settings, Backup, Diagnostics, Guide, Screen]) await p.preload();
}
import { fmtTime, getAutoClock, syncClock } from '../core/clock';

const TABS = [
  { id: 'lighting', sym: 'Li', label: 'Lighting', needsKeyboard: true, sub: 'Effects, your own colour for every key, and lighting that follows music or your screen.',
    steps: ['Choose what lights the keys: a built-in effect, your own colour per key, or music and screen.', 'Set it up. The keyboard picture shows roughly how it will look.', 'Click Apply to keyboard (or Start for music and screen). Nothing changes on the keyboard until you do.'] },
  { id: 'screen', sym: 'Sc', label: 'Screen', needsKeyboard: false, sub: 'Put a GIF or picture on the 135 × 240 screen.',
    steps: ['Choose what to show: a built-in animation, your own file, GIPHY, a link, a drawing or the factory animation.', 'Check the preview. For your own pictures, pick Fill, Whole or Stretch.', 'Connect the USB cable and click Upload.'] },
  { id: 'keymap', sym: 'Km', label: 'Keymap', needsKeyboard: true, sub: 'Change what any key does, on the normal layer and while holding Fn.',
    steps: ['Choose the base layer or the Fn layer.', 'Click a key on the picture and pick what it should do: another key or shortcut, a media key, a mouse button, a macro, or nothing.', 'Click Write to send the layer. Export saves your layout as a file you can import later.'] },
  { id: 'macros', sym: 'Mc', label: 'Macros', needsKeyboard: true, sub: 'Record a key sequence once, then run it from any key.',
    steps: ['Click + New macro, then Record, and type the sequence.', 'Adjust the timing in the delay boxes, or add a pause after any key with +⏱.', 'Write the macros over the USB cable, then bind each one to a key in Keymap.'] },
  { id: 'guide', sym: 'Gd', label: 'Guide', needsKeyboard: false, sub: 'What every key and Fn shortcut does, and how to pair the keyboard.',
    steps: ['Choose the mode your keyboard is in. Switch between Normal press and Holding Fn to see both layers.', 'Tap a highlighted key to read what it does.', 'Pairing steps for Bluetooth and the 2.4 GHz receiver are further down.'] },
  { id: 'settings', sym: 'St', label: 'Settings', needsKeyboard: true, sub: 'Mac or Windows layout, key locks, sleep timer, the screen clock, profiles and reset.',
    steps: ['Pick your operating system so key names and setup tips match.', 'Change the settings you want, then click Apply. They are all sent together.', 'Turning the power switch off resets the screen clock. Click Sync Clock Now to set it.'] },
  { id: 'diagnostics', sym: 'Dx', label: 'Diagnostics', needsKeyboard: false, sub: 'Check every switch, and find keys that chatter or miss presses.',
    steps: ['Press every key. Each one turns green once it registers.', 'Roll your fingers across many keys at once to estimate the polling rate.', 'A red outline means a key fired twice; that switch may be dirty or worn.'] },
  { id: 'advanced', sym: 'Ad', label: 'Advanced', needsKeyboard: false, sub: 'Setup help, permissions and the installed app, with developer tools at the bottom.',
    steps: ['If the keyboard won\'t open on Linux, copy the permission rule from the setup card.', 'When reporting a bug, open Developer tools, copy the log and include the version from About this build.'] },
] as const;
type Tab = (typeof TABS)[number]['id'];
// In a narrow window the bottom bar shows the other tabs plus a More menu holding these.
const IN_MORE: readonly Tab[] = ['macros', 'settings', 'diagnostics', 'advanced'];
const TAB_KEY = 'kbwd.tab';
const loadTab = (): Tab => {
  // Remembered per browser tab only: a reload keeps your place, a new visit opens on Lighting.
  // A dock shortcut or opened file asks for a tab in the address (?tab=screen); drop it afterwards.
  const asked = tabFromUrl();
  if (asked) history.replaceState(null, '', location.pathname + location.hash);
  if (TABS.some((x) => x.id === asked)) { try { sessionStorage.setItem(TAB_KEY, asked!); } catch {} return asked as Tab; }
  try { localStorage.removeItem(TAB_KEY); const t = sessionStorage.getItem(TAB_KEY); return TABS.some((x) => x.id === t) ? (t as Tab) : 'lighting'; } catch { return 'lighting'; }
};

const MAX_LOG = 500;

export function App() {
  const install = useInstall();
  const update = useUpdate();
  const supported = hidSupported();
  const [conn, setConn] = useState<{ transport: Transport; device?: HIDDevice; label: string; screen?: HIDDevice } | null>(null);
  const [inspect, setInspect] = useState<HIDDevice | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [err, setErr] = useState('');
  const [tab, setTabState] = useState<Tab>(loadTab);
  // Bumped when a profile or reset changes the saved edits, so the editors on screen reload them.
  const [rev, setRev] = useState(0);
  // Set when another window or tab of this app holds the keyboard; retry connects here.
  const [elsewhere, setElsewhere] = useState<(() => Promise<void>) | null>(null);
  // Tabs with edits that haven't been sent to the keyboard; shown as a dot on the tile.
  const [unsent, setUnsent] = useState(unsentTabs);
  useEffect(() => onDraftsChange(() => setUnsent(unsentTabs())), []);
  const setTab = (t: Tab) => { if (t !== tab) window.scrollTo({ top: 0 }); setTabState(t); try { sessionStorage.setItem(TAB_KEY, t); } catch {} };

  const push = (e: LogEntry) => setLog((l) => [...l.slice(-MAX_LOG + 1), e]);
  const info = (text: string, dir: LogEntry['dir'] = 'info') => push({ t: Date.now(), dir, text });

  // Lights off while the computer is locked (Settings), whichever page is open.
  const [lockDark, setLockDarkOn] = useState(getLockDark);
  useEffect(() => onLockDarkChange(() => setLockDarkOn(getLockDark())), []);
  useEffect(() => {
    const t = conn?.transport;
    if (!t || !lockDark) return;
    let stop: (() => void) | null = null, gone = false;
    void (async () => {
      if (!(await lockPermissionGranted())) { info('Lights off when locked is on, but the browser no longer allows it. Turn it on again in Settings.'); return; }
      try { const s = await watchLock(t, (x) => info(x)); if (gone) s(); else stop = s; }
      catch (e) { info(`Lights off when locked couldn't start: ${(e as Error).message}`, 'error'); }
    })();
    return () => { gone = true; stop?.(); };
  }, [conn, lockDark]);

  const [waking, setWaking] = useState(false);
  const [reloading, setReloading] = useState(false);
  // Advanced → Developer tools stays open for the rest of the visit once opened.
  const [devOpen, setDevOpenState] = useState(() => { try { return sessionStorage.getItem('kbwd.devOpen') === '1'; } catch { return false; } });
  const setDevOpen = (o: boolean) => { setDevOpenState(o); try { sessionStorage.setItem('kbwd.devOpen', o ? '1' : ''); } catch {} };
  const connRef = useRef(conn);
  connRef.current = conn;
  // After you connect from the Connect card, the card stays a moment while the board lights up.
  const [booting, setBooting] = useState(false);
  const wantBoot = useRef(false);
  useEffect(() => { if (!booting) return; const t = setTimeout(() => setBooting(false), 1600); return () => clearTimeout(t); }, [booting]);

  // Expose upload to the headless API while a USB keyboard with screen access is connected.
  useEffect(() => {
    const c = conn;
    setUploader(c?.screen && c.transport.kind === 'usb'
      ? (frames, onProgress) => uploadScreen(c.transport, c.screen!, screenImage(frames), onProgress)
      : null);
  }, [conn]);

  const attach = async (transport: Transport, label: string, device?: HIDDevice, screen?: HIDDevice) => {
    if (!transport.mock && !(await claimKeyboard())) {
      info('The keyboard is in use in another window or tab of this app.');
      setElsewhere(() => () => attach(transport, label, device, screen));
      return;
    }
    setElsewhere(null);
    await connRef.current?.transport.close();
    transport.onLog(push);
    await transport.open();
    setConn({ transport, device, label, screen });
    if (wantBoot.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) setBooting(true);
    wantBoot.current = false;
    info(`Connected: ${label}`);
    if (getAutoClock()) {
      syncClock(transport, new Date(), true)
        .then((d) => info(`Clock set to ${fmtTime(d)}`))
        .catch((e) => info(`Couldn't set the clock: ${(e as Error).message}`, 'error'));
    }
  };

  const fromHid = async (c: Connected | null, quiet = false) => {
    if (!c) {
      if (!quiet) setErr('No supported keyboard selected. If no device picker appeared, this browser (for example an in-app or embedded browser) can\'t grant device access: open the page in desktop Chrome or Edge. Otherwise use "Inspect any HID device" to see what your keyboard exposes.');
      return;
    }
    await attach(c.transport, c.model.name, c.device, c.screen);
  };

  const guard = (fn: () => Promise<void>) => async () => {
    setErr('');
    try { await fn(); } catch (e) {
      if ((e as DOMException).name === 'NotFoundError') return;
      const m = (e as Error).message;
      const hint = /open/i.test(m)
        ? getOS() === 'linux' ? ' On Linux this usually means the permission rule is missing: see Advanced → Setup.'
          : getOS() === 'windows' ? ' Quit AULA\'s own app if it is running, then try again.' : ''
        : '';
      setErr(m + hint);
    }
  };

  const describeDev = (d: HIDDevice) =>
    `${d.productName || '?'} ${d.vendorId.toString(16).padStart(4, '0')}:${d.productId.toString(16).padStart(4, '0')} ` +
    `[${d.collections.map((c) => `${(c.usagePage ?? 0).toString(16)}/${(c.usage ?? 0).toString(16)}`).join(', ')}]` +
    (d.opened ? ' (open)' : '');

  const connect = guard(async () => {
    wantBoot.current = true;
    try {
      const { conn: c, devices } = await requestKeyboard();
      if (!devices.length) return; // picker cancelled
      info(`Picked: ${devices.map(describeDev).join(' · ')}`);
      await fromHid(c);
    } catch (e) {
      if ((e as DOMException).name !== 'NotFoundError') info(`Connect failed: ${(e as Error).message}`, 'error');
      throw e;
    } finally { wantBoot.current = false; } // a cancelled picker mustn't make a later auto-reconnect play it
  });
  const mock = (k: TransportKind) => guard(async () => {
    wantBoot.current = true;
    try { const t = new MockTransport(k); await attach(t, t.name); } finally { wantBoot.current = false; }
  });
  const disconnect = guard(async () => { await conn?.transport.close(); setConn(null); releaseKeyboard(); info('Disconnected'); });
  // Another window asked for the keyboard ("Use it here" there): let go of it.
  useEffect(() => onReleaseRequest(async () => {
    await connRef.current?.transport.close().catch(() => {});
    setConn(null); releaseKeyboard();
    info('Disconnected: the keyboard is now used in another window');
    setErr('The keyboard is now used in another window or tab of this app. Click Connect to use it here again.');
  }), []);
  const useHere = async () => {
    const retry = elsewhere;
    askToRelease();
    if (retry && (await claimKeyboard(4000))) { setElsewhere(null); await guard(retry)(); }
    else setErr('The other window didn\'t let go of the keyboard. Close it, then click Connect here.');
  };
  // Dock shortcuts and opened files can ask for a tab while the app is already open.
  useEffect(() => {
    const go = () => { const t = takeWantedTab(); if (TABS.some((x) => x.id === t)) setTab(t as Tab); };
    go(); // a launch may have arrived before this listener existed
    return onPwaChange(go);
  }, [tab]);

  const inspectAny = guard(async () => {
    const [d] = await requestAnyDevice();
    if (!d) return;
    info(`Inspecting ${describeDev(d)}`);
    if (!d.opened) await d.open().catch((e) => info(`Couldn't open for listening: ${(e as Error).message}`, 'error'));
    d.oninputreport = (e) => push({ t: Date.now(), dir: 'in', text: `[inspect report ${e.reportId}] ${toHex(new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength))}` });
    setInspect(d);
  });

  useEffect(() => {
    if (!supported) return;
    navigator.hid.getDevices().then((ds) => {
      info(ds.length ? `Authorised devices: ${ds.map(describeDev).join(' · ')}` : 'No devices authorised yet. Click Connect keyboard.');
    });
    restoreKeyboard()
      .then((c) => fromHid(c, true))
      .catch((e) => info(`Auto-reconnect failed: ${(e as Error).message}`, 'error'));
    const onDisc = (e: HIDConnectionEvent) => {
      setConn((c) => (c?.device === e.device ? (info('Keyboard unplugged', 'error'), releaseKeyboard(), null) : c));
      setInspect((d) => (d === e.device ? null : d));
    };
    // Plugging in the cable or receiver again reconnects without a click.
    const onConn = (e: HIDConnectionEvent) => {
      if (connRef.current) return;
      const c = toConnected(e.device);
      if (c) withScreen(c).then((x) => fromHid(x, true)).catch((e2) => info(`Auto-connect failed: ${(e2 as Error).message}`, 'error'));
    };
    const offWake = onWakeWait(setWaking);
    navigator.hid.addEventListener('disconnect', onDisc);
    navigator.hid.addEventListener('connect', onConn);
    return () => {
      offWake();
      navigator.hid.removeEventListener('disconnect', onDisc);
      navigator.hid.removeEventListener('connect', onConn);
    };
  }, []);

  const cur = TABS.find((t) => t.id === tab)!;
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const inMore = IN_MORE.includes(tab);
  useEffect(() => {
    if (!moreOpen) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener('keydown', close); document.addEventListener('pointerdown', close);
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('pointerdown', close); };
  }, [moreOpen]);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  // Arrow keys move between tabs (roving tabindex), as in a native sidebar.
  const onTabKey = (e: KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const next = TABS[(n + TABS.length) % TABS.length].id;
    setTab(next);
    tabRefs.current[next]?.focus();
  };
  // Keep the selected tab visible in the scrolling bottom tab bar.
  useEffect(() => { tabRefs.current[tab]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }, [tab]);
  const powering = booting && !!conn; // not if it was unplugged during the sweep
  const showCard = cur.needsKeyboard && (!conn || powering);
  // The lighting last applied, for the glow under the selected tab and the power-on sweep.
  const light = keyLight();
  const navGlow = light && !light.off ? `--kbd-glow:${light.rainbow ? '#8a7dff' : light.color}` : undefined;
  const osName = getOS() === 'mac' ? 'macOS' : getOS() === 'linux' ? 'Linux' : 'Windows';

  return (
    <div class="app">
      <aside class="side" aria-label="Sections" style={navGlow}>
        <div class="brand">
          <span class="logo" aria-hidden="true"><Icon name="keyboard" size={20} /></span>
          <h1>aula<br />s75 pro<br />driver</h1>
          <VersionTag />
        </div>
        <nav role="tablist" aria-label="Sections" aria-orientation="vertical" onKeyDown={onTabKey}>
          {TABS.map((t, i) => (
            <Fragment key={t.id}>
              {t.id === 'settings' && <div class="sep" role="presentation" />}
              <button id={`tab-${t.id}`} role="tab" aria-selected={tab === t.id} aria-controls="panel"
                tabIndex={tab === t.id ? 0 : -1} ref={(el) => { tabRefs.current[t.id] = el; }}
                onClick={() => setTab(t.id)} class={`el${t.needsKeyboard && !conn ? ' dim' : ''}${IN_MORE.includes(t.id) ? ' in-more' : ''}`}>
                <span class="el-n" aria-hidden="true">{i + 1}</span>
                <span class="el-s" aria-hidden="true">{t.sym}</span>
                <span class="el-l">{t.label}</span>
                {unsent.has(t.id) && <span class="unsent" title="Changes not sent to the keyboard yet"><span class="sr-only">, changes not sent</span></span>}
              </button>
            </Fragment>
          ))}
        </nav>
        <div class="more" ref={moreRef}>
          <button class="el more-btn" aria-haspopup="true" aria-expanded={moreOpen} aria-current={inMore ? 'page' : undefined}
            onClick={() => setMoreOpen(!moreOpen)}>
            <span class="el-s" aria-hidden="true">···</span>
            <span class="el-l">{inMore ? cur.label : 'More'}</span>
            {IN_MORE.some((id) => unsent.has(id)) && <span class="unsent" title="Changes not sent to the keyboard yet"><span class="sr-only">, changes not sent</span></span>}
          </button>
          {moreOpen && (
            <div class="more-menu" role="group" aria-label="More sections">
              {TABS.filter((t) => IN_MORE.includes(t.id)).map((t) => (
                <button key={t.id} class={tab === t.id ? 'sel' : ''} aria-current={tab === t.id ? 'page' : undefined}
                  onClick={() => { setTab(t.id); setMoreOpen(false); }}>
                  <span class="more-sym" aria-hidden="true">{t.sym}</span>{t.label}
                  {unsent.has(t.id) && <span class="unsent-inline">not sent</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      <header class="bar">
        <span class="bar-brand" aria-hidden="true"><span class="logo"><Icon name="keyboard" size={16} /></span>s75 pro<span class="bb-long"> driver</span></span>
        <StatusPills transport={conn?.transport} label={conn?.label} screen={!!conn?.screen} />
        <span class="spacer" />
        {install.state === 'ready' && <button class="install" onClick={install.install} title="Install as an app on this computer"><Icon name="download" size={17} /><span class="long">install app</span></button>}
        {/* Just before tips, so github and support stay put when it comes and goes. */}
        {conn
          ? <button onClick={disconnect}>Disconnect</button>
          : !(cur.needsKeyboard) && <button class="primary" onClick={connect} disabled={!supported}>Connect<span class="long"> Keyboard</span></button>}
        <TipsToggle />
        <a class="gh" href={REPO} target="_blank" rel="noopener noreferrer" aria-label="Source code on GitHub" title="Source code on GitHub">
          <Icon name="github" size={18} /><span class="long">github</span></a>
        <SupportButton />
      </header>

      <main class="content">
        {!supported && <p class="banner" role="note">This browser has no WebHID, so it can't talk to the keyboard. Open this page in desktop Chrome, Edge or Opera. You can still look around with the demo keyboard.</p>}
        {elsewhere && <div class="notice" role="status"><span>This app is already connected to the keyboard in another window or tab. Only one can talk to it at a time.</span>
          <button class="primary" onClick={useHere}>Use it here</button></div>}
        {err && <div class="notice" role="alert"><span>{err}</span><button class="x" aria-label="Dismiss" onClick={() => setErr('')}>✕</button></div>}

        <div class="panel" key={tab} id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} data-tab={tab}>
          <div class="page-head">
            {!showCard && <PageArt tab={tab} />}
            <span class="el-big" aria-hidden="true"><span class="el-n">{TABS.indexOf(cur) + 1}</span>{cur.sym}</span>
            <div><h2 class="page-title">{cur.label}</h2><p class="muted">{cur.sub}</p></div>
          </div>
          <PageTips steps={cur.steps} />
          {showCard ? (
            <section class={powering ? 'card empty booting' : 'card empty'}>
              <Board3D class={powering ? `power${light?.rainbow ? ' rainbow' : ''}` : 'standby'} style={`--lc:${light && !light.off ? light.color : '#fff'}`}
                vars={(_d, x, y) => `--d:${Math.hypot(x, y * 0.45).toFixed(3)}`} />
              <h3>{powering ? 'Connected' : 'Connect your keyboard'}</h3>
              <p class="muted">{powering ? `${conn?.label}. Opening ${cur.label}…` : 'Plug in the USB cable or the 2.4 GHz receiver, then choose Connect Keyboard. Bluetooth works for typing, but a browser can\'t change settings over it.'}</p>
              <div class="row wrap" style={`justify-content:center${powering ? ';visibility:hidden' : ''}`} inert={powering}>
                <button class="primary" onClick={connect} disabled={!supported}>Connect Keyboard</button>
                <Tip label="About connecting">Your browser shows a list of devices. Pick the AULA keyboard or its receiver and click Connect. The page only talks to the device you pick.</Tip>
                <button onClick={mock('usb')}>Try a demo (no keyboard)</button>
                <Tip label="About the demo">The demo acts like a keyboard on a USB cable, so you can try every page without one. Nothing is sent anywhere. A 2.4 GHz demo is in Advanced.</Tip>
              </div>
            </section>
          ) : conn && (
            <>
              {tab === 'lighting' && <LightingPage key={conn.label} id={conn.label} transport={conn.transport} />}
              {tab === 'keymap' && <Keymap key={conn.label} transport={conn.transport} />}
              {tab === 'macros' && <Macros key={conn.label} transport={conn.transport} onBind={() => setTab('keymap')} />}
              {tab === 'settings' && <>
                <Platform key={rev} transport={conn.transport} />
                <Settings key={`${conn.label}#${rev}`} transport={conn.transport} />
                <Actions transport={conn.transport} />
                <LockDarkCard />
                <Backup transport={conn.transport} onChanged={() => setRev((n) => n + 1)} />
              </>}
            </>
          )}

          {tab === 'screen' && <Screen key={conn?.label ?? 'none'} transport={conn?.transport} screen={conn?.screen} onGrant={connect} onConnect={connect} />}
          {tab === 'guide' && <Guide />}
          {tab === 'diagnostics' && <Diagnostics connection={conn?.transport.kind} />}

          {tab === 'advanced' && <>
            <section class="card"><h2>Setup for {osName}</h2>
              {getOS() !== 'mac' && <p class="notice small" role="note">So far every feature has been tested on macOS only. It should work on {osName} too; if something doesn't, please <a href={`${REPO}/issues/new`} target="_blank" rel="noopener noreferrer">report it</a>.</p>}
              <PlatformHelp os={getOS()} /></section>
            {!conn && <section class="card"><h2>Demo keyboards</h2>
              <p class="muted small">Try every page without a keyboard. Nothing is sent anywhere. The 2.4 GHz demo shows what changes over the receiver.</p>
              <div class="row wrap"><button onClick={mock('usb')}>USB demo</button><button onClick={mock('dongle')}>2.4 GHz demo</button></div></section>}
            <InstallCard state={install.state} onInstall={install.install} />
            <Permissions />
            <BuildInfo />
            {/* Tools for debugging and reverse engineering, out of the way of everyday help. */}
            <details class="dev-tools" open={devOpen} onToggle={(e) => setDevOpen((e.currentTarget as HTMLDetailsElement).open)}>
              <summary class="card"><h2>Developer tools</h2>
                <span class="muted small">Device details, the raw command console, an HID inspector and the log of everything sent. Copy the log when you report a bug.</span></summary>
              <div class="dev-body">
                {conn?.device && <section class="card"><h2>Device</h2><DeviceInfo device={conn.device} /></section>}
                {conn && <Console key={conn.label} transport={conn.transport} />}
                <section class="card">
                  <header class="row">
                    <h2>Inspect Any HID Device</h2>
                    <span class="spacer" />
                    <button onClick={inspectAny} disabled={!supported}>Choose Device…</button>
                  </header>
                  <p class="muted small">Pick any HID device on this computer, such as the trackpad or one interface of the receiver, to see its
                    collections and watch its input reports. It only reads; nothing is sent to the device.</p>
                  {inspect && <DeviceInfo device={inspect} />}
                </section>
                <Log entries={log} onClear={() => setLog([])} />
              </div>
            </details>
          </>}
        </div>
        <a class="ai-badge" href={`${REPO}#credits-and-license`} target="_blank" rel="noopener noreferrer" title="How AI was used to build this">
          <img src="./made-with-ai.svg" width={312} height={40} alt="Made with AI, tested by a human on a real keyboard" />
        </a>
        <p class="foot feedback">Something confusing, missing or broken on the {cur.label} page?{' '}
          <a href={`${REPO}/issues/new?title=${encodeURIComponent(`${cur.label}: `)}`} target="_blank" rel="noopener noreferrer">Tell us on GitHub</a>.</p>
        <p class="foot">everything runs in your browser. the page goes online only for GIPHY search, links you paste, and SupportKori's support panel, which loads in the background so it opens instantly.<br />
          open source on <a href={REPO} target="_blank" rel="noopener noreferrer">github.com/tahmidxp96/aula-s75-pro-web-driver</a>. an unofficial project, not made or endorsed by AULA. built with AI assistance and tested on a real keyboard, on macOS only so far; it should work on Windows and Linux too. AULA, S75 Pro and the brand and tool logos in the screen library are trademarks of their owners; no affiliation is implied. provided as is, with no warranty.</p>
      </main>

      {update.ready && <p class="toast update" role="status">A new version is ready. Finish what you're doing, then
        <button class="primary" disabled={reloading} onClick={() => {
          // Show that the click registered; re-enable if the page is still here (for example
          // after cancelling the browser's "Leave site?" question during a long job).
          setReloading(true); setTimeout(() => setReloading(false), 8000); update.apply();
        }}>{reloading ? 'Reloading…' : 'Reload'}</button></p>}
      {waking && <p class="toast" role="status"><span class="spinner" />The keyboard seems to be asleep. Press any key on it to continue.</p>}
    </div>
  );
}

/** Advanced tab: install the site as an app, or say how. */
function InstallCard({ state, onInstall }: { state: 'installed' | 'ready' | 'unavailable'; onInstall: () => void }) {
  return (
    <section class="card">
      <header class="row"><h2>Install as an app</h2><span class="spacer" />
        {state === 'ready' && <button class="primary" onClick={onInstall}><Icon name="download" size={16} /> Install app</button>}</header>
      {state === 'installed'
        ? <p class="muted small">You're using the installed app. It opens in its own window and works offline, except GIPHY search, links you paste and the support panel.</p>
        : <p class="muted small">Installing adds AULA S75 Pro Web Driver to your dock, taskbar or app list, opens it in its own window and lets it start without a connection.
          {state === 'ready' ? ' Click Install app.' : ' In Chrome or Edge, click the install icon at the right end of the address bar, or look for Install in the browser menu.'}
          {' '}When a new version is out, a Reload button appears. Nothing changes until you click it.</p>}
    </section>
  );
}
