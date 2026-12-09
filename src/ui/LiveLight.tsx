import { useEffect, useRef, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { S75PRO } from '../devices/layouts/s75pro';
import { keyPositions, type KeyPos } from '../devices/layouts/positions';
import { KeyboardView } from './KeyboardView';
import { ColorField } from './ColorField';
import { Status } from './Status';
import { Tip } from './tips';
import { hexColor, parseColor } from '../protocol/s75pro/lighting';
import type { KeyColors, Rgb } from '../protocol/s75pro/perkey';
import { sendLiveFrame, setLiveStopper, stopLive } from '../core/live';
import { loadJson, saveJson } from './storage';
import { hsl } from './PerKey';
import { InstallHint } from './InstallHint';
import { micBlockedHelp } from './Permissions';
import { setBusy } from '../core/pwa';
import { setLiveOn } from '../core/lightOn';
import { sleep } from '../util/hex';
import { decodeForKeys, frameAt, KEY_FRAMES_MAX, type KeyFrame } from '../media/keys';

const KEYS = keyPositions(S75PRO);
const ROWS = S75PRO.rows.length;
const OPTS = 'kbwd.live';
/** Stop after this long without one frame accepted (the keyboard unplugged, or it refuses live colours). */
const GIVE_UP_MS = 3000;

type Source = 'mic' | 'tab' | 'screen' | 'gif';
type Style = 'bars' | 'pulse';
type Scheme = 'gyr' | 'rainbow' | 'single';
interface Opts { source: Source; style: Style; scheme: Scheme; color: string; sensitivity: number; level: number; background: boolean; boost: boolean; fast: boolean;
  /** chosen microphone's deviceId; '' is the system default */ micId: string }
const DEFAULTS: Opts = { source: 'mic', style: 'bars', scheme: 'gyr', color: '#00c8ff', sensitivity: 5, level: 100, background: true, boost: true, fast: false, micId: '' };

/** Lists microphones. Names stay empty until the site has microphone access. */
async function listMics(): Promise<MediaDeviceInfo[]> {
  const all = await navigator.mediaDevices?.enumerateDevices().catch(() => []) ?? [];
  return all.filter((d) => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications');
}

const RAW_AUDIO = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

/** Microphone stream, falling back to the default when the saved one is unplugged. */
async function openMic(id: string): Promise<MediaStream> {
  if (!id) return navigator.mediaDevices.getUserMedia({ audio: RAW_AUDIO });
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { ...RAW_AUDIO, deviceId: { exact: id } } });
  } catch (e) {
    if ((e as Error).name !== 'OverconstrainedError' && (e as Error).name !== 'NotFoundError') throw e;
    return navigator.mediaDevices.getUserMedia({ audio: RAW_AUDIO });
  }
}

type Controller = { setFocusBehavior(b: 'focus-captured-surface' | 'no-focus-change'): void };
const CaptureCtl = (globalThis as { CaptureController?: new () => Controller }).CaptureController;

/**
 * Asks to share a tab, window or screen. Chrome normally brings a shared tab or window to the
 * front, which hides this page; the CaptureController asks it to leave focus here instead.
 */
async function share(sound: boolean): Promise<MediaStream> {
  const controller = CaptureCtl ? new CaptureCtl() : undefined;
  const opts = {
    // Open the picker on Tabs: on a Mac a tab is the only thing whose sound Chrome can share.
    video: sound ? { displaySurface: 'browser' } : { frameRate: 15 },
    audio: sound ? { ...RAW_AUDIO, suppressLocalAudioPlayback: false } : false,
    ...(sound ? { systemAudio: 'include', windowAudio: 'system' } : {}),
    selfBrowserSurface: 'exclude', surfaceSwitching: 'include',
    ...(controller ? { controller } : {}),
  } as DisplayMediaStreamOptions;
  const stream = await navigator.mediaDevices.getDisplayMedia(opts);
  // Must run straight after the promise settles. Screens can't take focus, so it may throw there.
  try { controller?.setFocusBehavior('no-focus-change'); } catch {}
  return stream;
}

const scale = (c: Rgb, f: number): Rgb => [c[0] * f, c[1] * f, c[2] * f].map((v) => Math.round(Math.min(255, Math.max(0, v)))) as Rgb;

/** Colour for a point in the music display; t is height (0 bottom, 1 top), x is across. */
function schemeColor(o: Opts, x: number, t: number): Rgb {
  if (o.scheme === 'rainbow') return hsl(x * 330, 1, 0.5);
  if (o.scheme === 'single') return parseColor(o.color);
  return hsl(120 - Math.min(1, t) * 120, 1, 0.5); // green → yellow → red
}

/** Frequency band edges, log spaced from 40 Hz to 12 kHz, one band per key column. */
const COLUMNS = 16;
const EDGES = Array.from({ length: COLUMNS + 1 }, (_, i) => 40 * Math.pow(12000 / 40, i / COLUMNS));

export function musicFrame(o: Opts, bands: number[], overall: number): KeyColors {
  const out: KeyColors = {};
  const f = o.level / 100;
  for (const k of KEYS) {
    const height = 1 - (k.row + 0.5) / ROWS; // bottom row ≈ 0.08, top row ≈ 0.92
    if (o.style === 'pulse') {
      out[k.idx] = scale(schemeColor(o, k.x, overall), f * (o.background ? 0.08 + 0.92 * overall : overall));
      continue;
    }
    const lvl = bands[Math.min(COLUMNS - 1, Math.floor(k.x * COLUMNS))] ?? 0;
    const lit = lvl >= height - 0.5 / ROWS;
    const c = schemeColor(o, k.x, height);
    out[k.idx] = lit ? scale(c, f) : o.background ? scale(c, f * 0.08) : [0, 0, 0];
  }
  return out;
}

const GRID_W = 32, GRID_H = 12;
export function screenFrame(o: Opts, px: Uint8ClampedArray, keys: KeyPos[] = KEYS): KeyColors {
  const out: KeyColors = {};
  const f = o.level / 100;
  for (const k of keys) {
    const cx = Math.min(GRID_W - 2, Math.floor(k.x * GRID_W)), cy = Math.min(GRID_H - 2, Math.floor(k.y * GRID_H));
    const c = [0, 0, 0];
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const i = ((cy + dy) * GRID_W + cx + dx) * 4;
      c[0] += px[i]; c[1] += px[i + 1]; c[2] += px[i + 2];
    }
    let rgb = c.map((v) => v / 4);
    if (o.boost) { const m = (rgb[0] + rgb[1] + rgb[2]) / 3; rgb = rgb.map((v) => m + (v - m) * 1.7); }
    out[k.idx] = scale(rgb as Rgb, f);
  }
  return out;
}

export function LiveLight({ transport }: { transport: Transport }) {
  const [o, setO] = useState<Opts>(() => loadJson(OPTS, DEFAULTS));
  const [running, setRunning] = useState(false);
  const [colors, setColors] = useState<KeyColors>({});
  const [fps, setFps] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [msg, setMsg] = useState('');
  // The picture or GIF for "Picture on the keys"; kept for this visit only.
  const [gif, setGif] = useState<{ name: string; frames: KeyFrame[] } | null>(null);
  const optsRef = useRef(o);
  const stopRef = useRef<(() => Promise<void>) | null>(null);
  const set = (p: Partial<Opts>) => setO((x) => { const n = { ...x, ...p }; saveJson(OPTS, n); optsRef.current = n; return n; });
  const usb = transport.kind === 'usb';
  const music = o.source === 'mic' || o.source === 'tab';
  const pictures = o.source === 'gif';

  useEffect(() => () => { void stopRef.current?.(); }, []);
  useEffect(() => {
    if (o.source !== 'mic' || !navigator.mediaDevices) return;
    const load = () => void listMics().then(setMics);
    load();
    navigator.mediaDevices.addEventListener('devicechange', load);
    return () => navigator.mediaDevices.removeEventListener('devicechange', load);
  }, [o.source]);
  const named = mics.some((m) => m.label);

  const start = async () => {
    setMsg('');
    await stopLive();
    if (o.source === 'mic') {
      const st = await navigator.permissions?.query({ name: 'microphone' as PermissionName }).catch(() => null);
      if (st?.state === 'denied') { setMsg('Failed: ' + micBlockedHelp()); return; }
    }
    if (pictures && !gif) { setMsg('Choose a picture or GIF first.'); return; }
    let stream: MediaStream;
    try {
      stream = pictures ? new MediaStream() : o.source === 'mic' ? await openMic(o.micId) : await share(o.source === 'tab');
      if (o.source === 'mic') void listMics().then(setMics); // names are readable now
    } catch (e) {
      const denied = (e as Error).name === 'NotAllowedError';
      setMsg(!denied ? 'Failed: ' + (e as Error).message
        : o.source === 'mic' ? 'Failed: ' + micBlockedHelp()
        : 'Stopped: sharing was cancelled. Start again and pick a screen, window or tab.');
      return;
    }
    if (o.source === 'tab' && !stream.getAudioTracks().length) {
      stream.getTracks().forEach((t) => t.stop());
      const surface = (stream.getVideoTracks()[0]?.getSettings() as { displaySurface?: string } | undefined)?.displaySurface;
      const mac = /Mac/.test(navigator.platform);
      setMsg('Failed: no sound was shared. ' + (surface && surface !== 'browser' && mac
        ? 'On a Mac, Chrome can only share sound from a tab. Start again, choose the Chrome Tab option, pick the tab playing music and keep "Also share tab audio" on.'
        : 'Start again, pick the tab playing music and keep "Also share tab audio" on. On Windows you can also share the entire screen with "Also share system audio".'));
      return;
    }

    // Set up the source.
    let read: () => KeyColors;
    let ctx: AudioContext | null = null;
    const video = document.createElement('video');
    if (pictures) {
      const fs = gif!.frames, t0 = performance.now();
      read = () => screenFrame(optsRef.current, fs[frameAt(fs, performance.now() - t0)].px);
    } else if (music) {
      ctx = new AudioContext();
      // Created after the permission prompt, so Chrome may start it paused, and a paused
      // context reports silence. Resume it explicitly.
      await ctx.resume().catch(() => {});
      const an = ctx.createAnalyser();
      an.fftSize = 2048; an.smoothingTimeConstant = 0.6;
      ctx.createMediaStreamSource(stream).connect(an);
      const bins = new Uint8Array(an.frequencyBinCount);
      const hz = ctx.sampleRate / an.fftSize;
      const levels = new Array(COLUMNS).fill(0);
      let overall = 0;
      read = () => {
        an.getByteFrequencyData(bins);
        const gain = 0.4 + optsRef.current.sensitivity * 0.18;
        for (let c = 0; c < COLUMNS; c++) {
          const a = Math.max(1, Math.floor(EDGES[c] / hz)), b = Math.max(a + 1, Math.floor(EDGES[c + 1] / hz));
          let sum = 0; for (let i = a; i < b; i++) sum += bins[i];
          const v = Math.min(1, Math.max(0, (sum / (b - a) / 255 - 0.15) * 1.6 * gain));
          levels[c] = v > levels[c] ? v : levels[c] * 0.82 + v * 0.18; // fast rise, slow fall
        }
        const bass = (levels[0] + levels[1] + levels[2] + levels[3]) / 4;
        overall = bass > overall ? bass : overall * 0.85 + bass * 0.15;
        return musicFrame(optsRef.current, levels, overall);
      };
    } else {
      const cv = Object.assign(document.createElement('canvas'), { width: GRID_W, height: GRID_H });
      const g = cv.getContext('2d', { willReadFrequently: true })!;
      // Chrome can pause a hidden <video> when the page isn't visible; reading frames from the
      // track itself keeps the colours coming while you're in another window or tab.
      const Processor = (globalThis as { MediaStreamTrackProcessor?: new (o: { track: MediaStreamTrack }) => { readable: ReadableStream<VideoFrame> } }).MediaStreamTrackProcessor;
      if (Processor) {
        const reader = new Processor({ track: stream.getVideoTracks()[0] }).readable.getReader();
        void (async () => {
          for (;;) {
            const { value, done } = await reader.read().catch(() => ({ value: undefined, done: true }));
            if (done || !value) break;
            g.drawImage(value, 0, 0, GRID_W, GRID_H);
            value.close();
          }
        })();
      } else {
        video.muted = true; video.playsInline = true; video.srcObject = stream;
        await video.play();
      }
      read = () => { if (!Processor) g.drawImage(video, 0, 0, GRID_W, GRID_H); return screenFrame(optsRef.current, g.getImageData(0, 0, GRID_W, GRID_H).data); };
    }

    // Stream frames until stopped. HID calls are awaited back to back (no timers), so the
    // loop keeps running while the page is in the background, for example during a game.
    // Like AULA's driver, a frame the keyboard refuses is skipped; only a run of failures
    // lasting GIVE_UP_MS stops it. The first frame goes to the traffic log for bug reports.
    let live = true, frames = 0, sent = 0, last = performance.now(), failingSince = 0;
    const loop = (async () => {
      // `live` is cleared by stop(), from outside this loop.
      // oxlint-disable-next-line no-unmodified-loop-condition
      while (live) {
        const c = read();
        let problem = '';
        try {
          const r = await sendLiveFrame(transport, c, optsRef.current.fast, sent === 0);
          if (!r.accepted) problem = `the keyboard refused the colours (reply ${r.reply.toString(16).padStart(2, '0')})`;
        } catch (e) { problem = (e as Error).message.replace(/\.$/, ''); }
        sent++;
        const now = performance.now();
        if (problem) {
          failingSince ||= now;
          setSkipped((n) => n + 1);
          if (now - failingSince >= GIVE_UP_MS) {
            if (live) setMsg(`Failed: ${problem}. Live lighting stopped. The first frame is in the traffic log under Advanced.`);
            break;
          }
          await sleep(50);
          continue;
        }
        failingSince = 0;
        setColors(c);
        frames++;
        if (now - last >= 1000) { setFps(Math.round((frames * 1000) / (now - last))); frames = 0; last = now; }
        await Promise.resolve();
      }
    })();
    const stop = async () => {
      if (!live) return;
      live = false;
      await loop;
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
      await ctx?.close();
      stopRef.current = null;
      setBusy('live', false); setLiveOn(false);
      setRunning(false); setFps(0); setSkipped(0);
    };
    stopRef.current = stop;
    setLiveStopper(stop);
    stream.getTracks().forEach((t) => t.addEventListener('ended', () => { void stopLive(); setMsg('Sharing ended, so live lighting stopped.'); }));
    loop.then(() => { if (live) void stopLive(); });
    setBusy('live', true); setLiveOn(true);
    setRunning(true);
    setMsg(pictures ? `Running. ${gif!.name} is playing on the keys.` : o.source === 'screen' ? 'Running. The keys follow your screen.' : 'Running. Play some music.');
  };

  const stop = async () => {
    await stopLive();
    setMsg('Stopped. If the keys keep the last colours, apply an effect or your per-key colours again.');
  };

  const opt = <K extends keyof Opts>(k: K, v: Opts[K], label: string) => (
    <button key={String(v)} role="radio" aria-checked={o[k] === v} disabled={running && k === 'source'} onClick={() => set({ [k]: v } as Partial<Opts>)}>{label}</button>
  );

  const keyVars = (d: { idx?: number }) => { const c = d.idx !== undefined ? colors[d.idx] : undefined; return `--kc:${c ? hexColor(c) : '#000'}`; };
  // The aura behind the preview takes the average colour of all keys.
  const glow = (() => {
    const cs = Object.values(colors);
    if (!cs.length) return '#000';
    const sum = cs.reduce((a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]], [0, 0, 0]);
    return hexColor(sum.map((v) => Math.round(v / cs.length)));
  })();

  const aura = Object.keys(colors).length ? `;--aura:${glow}` : '';

  return (
    <section class="card">
      <header class="row">
        <h2>Music and screen lighting</h2>
        <Tip label="About live lighting">The page works out a colour for every key many times a second and streams it to the keyboard, the same way AULA's Windows app does its music mode. Nothing is saved on the keyboard, and it only runs while this page is open.</Tip>
      </header>
      <p class="muted small">Make the keys react to sound, follow the colours on your screen, or play a picture or GIF. Needs the USB cable.</p>
      {!usb && <p class="banner">Live lighting needs the USB cable. The receiver is too slow for it.</p>}
      <InstallHint id="live">Live lighting runs only while this page stays open. As an installed app it gets its own window, so you can keep it beside a game without losing it among your tabs or closing it by accident.</InstallHint>

      <figure class="deck static live" aria-hidden="true" style={`--lb:1${aura}`}><KeyboardView layout={S75PRO} varsFor={keyVars} /></figure>

      <div class="controls">
        <div class="field"><span>Source</span>
          <div class="seg" role="radiogroup" aria-label="Source">
            {opt('source', 'mic', 'Microphone')}{opt('source', 'tab', 'Tab or system sound')}{opt('source', 'screen', 'Screen colours')}{opt('source', 'gif', 'Picture or GIF')}
          </div>
        </div>
        {o.source === 'mic' && (
          <label class="field"><span>Microphone</span>
            <select value={mics.some((m) => m.deviceId === o.micId) ? o.micId : ''} disabled={running}
              onChange={(e) => set({ micId: (e.target as HTMLSelectElement).value })}>
              <option value="">System default</option>
              {mics.map((m, i) => <option key={m.deviceId} value={m.deviceId}>{m.label || `Microphone ${i + 1}`}</option>)}
            </select>
            {!named && mics.length > 0 && <span class="muted small">Names appear once you allow microphone access (click Start once).</span>}
          </label>
        )}
        {music && <>
          <div class="field"><span>Style</span>
            <div class="seg" role="radiogroup" aria-label="Style">{opt('style', 'bars', 'Spectrum bars')}{opt('style', 'pulse', 'Pulse')}</div>
          </div>
          <div class="field"><span>Colours</span>
            <div class="seg" role="radiogroup" aria-label="Colours">
              {opt('scheme', 'gyr', 'Green, yellow, red')}{opt('scheme', 'rainbow', 'Rainbow')}{opt('scheme', 'single', 'One colour')}
            </div>
            {o.scheme === 'single' && <ColorField label="Live colour" value={o.color} onChange={(h) => set({ color: h })} />}
          </div>
          <label class="field"><span>Sensitivity <b>{o.sensitivity}</b>/10</span>
            <input type="range" min={1} max={10} value={o.sensitivity} onInput={(e) => set({ sensitivity: Number((e.target as HTMLInputElement).value) })} /></label>
          <label class="check"><input type="checkbox" checked={o.background} onChange={(e) => set({ background: (e.target as HTMLInputElement).checked })} />
            <span>Background glow <span class="muted small">(quiet keys stay faintly lit)</span></span></label>
        </>}
        {pictures && (
          <div class="field"><span>Picture <span class="badge" title="New, and not yet checked on a real keyboard">experimental</span></span>
            <div class="row wrap">
              <label class="button">{gif ? 'Choose another…' : 'Choose a picture or GIF…'}<input type="file" accept="image/*" hidden disabled={running}
                onChange={async (e) => {
                  const f = (e.target as HTMLInputElement).files?.[0];
                  (e.target as HTMLInputElement).value = '';
                  if (!f) return;
                  setMsg('Reading the picture…');
                  try {
                    const frames = await decodeForKeys(f, GRID_W, GRID_H);
                    setGif({ name: f.name, frames });
                    setMsg(frames.length >= KEY_FRAMES_MAX ? `Loaded the first ${KEY_FRAMES_MAX} frames.` : '');
                  } catch (err) { setMsg(`Failed: couldn't read that picture (${(err as Error).message}).`); }
                }} /></label>
              {gif && <span class="muted small">{gif.name}, {gif.frames.length} frame{gif.frames.length === 1 ? '' : 's'}</span>}
            </div>
            <span class="muted small">The picture is cropped to the keyboard's shape. Each key shows the colour under it.</span>
          </div>
        )}
        {!music && <label class="check"><input type="checkbox" checked={o.boost} onChange={(e) => set({ boost: (e.target as HTMLInputElement).checked })} />
          <span>Stronger colours <span class="muted small">({pictures ? 'makes the keys livelier' : 'screens are mostly grey; this makes the keys livelier'})</span></span></label>}
        <label class="field"><span>Brightness <b>{o.level}</b>%</span>
          <input type="range" min={10} max={100} step={5} value={o.level} onInput={(e) => set({ level: Number((e.target as HTMLInputElement).value) })} /></label>
        <label class="check"><input type="checkbox" checked={o.fast} onChange={(e) => set({ fast: (e.target as HTMLInputElement).checked })} />
          <span>Faster refresh <span class="muted small">(smoother; turn off if the keys flicker or freeze)</span></span></label>
      </div>
      <p class="muted small">
        {o.source === 'mic' && 'Uses your microphone, so it hears the room as well as your speakers.'}
        {o.source === 'tab' && 'Your browser asks what to share. Pick the tab playing music and keep "Also share tab audio" on. On a Mac only tabs can share sound; Windows can also share all system sound.'}
        {o.source === 'screen' && 'Your browser asks which screen or window to share, and shows that it is being shared while this runs.'}
        {pictures && 'Plays the picture on the keys, looping, while this page is open. GIFs keep their own timing.'}
        {' '}Sound and pictures stay on this computer.</p>

      <div class="row wrap apply-bar">
        <span class="spacer" />
        <Status msg={msg} fallback={running ? 'Closing or reloading this page stops it; the browser asks first.' : !usb ? 'Start needs the USB cable.' : 'Nothing is sent until you start. Leaving the Lighting tab stops it.'} />
        {running && <span class="muted small">{fps} frames/s{skipped > 0 && `, ${skipped} skipped`}</span>}
        {running
          ? <button class="primary big" onClick={stop}>Stop</button>
          : <button class="primary big" onClick={start} disabled={!usb || (pictures && !gif)}>Start</button>}
      </div>
    </section>
  );
}
