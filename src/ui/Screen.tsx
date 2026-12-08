import { Tip } from './tips';
import { Status } from './Status';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { uploadScreen } from '../core/screen';
import { MAX_DELAY_MS, MAX_FRAMES, SCREEN_H, SCREEN_W, chunkCount } from '../protocol/s75pro/screen';
import { DEFAULT_OPTIONS, SAMPLES, encodeGif, prepareInWorker, sampleFile, screenImage, type PrepareOptions, type PrepareStats, type RgbaFrame } from '../media';
import { loadJson, saveJson } from './storage';
import { ColorField } from './ColorField';
import { GifLibrary } from './GifLibrary';
import { forgetFactoryGif, getFactoryGif, saveFactoryGif } from './factoryGif';
import { ScreenEditor } from './ScreenEditor';
import { InstallHint } from './InstallHint';
import { onPwaChange, setBusy, takePendingImage } from '../core/pwa';
import { getOS } from '../core/platform';

// Works without a keyboard too (prepare, edit, download); uploading needs one over USB.
interface Props { transport?: Transport; screen?: HIDDevice; onGrant: () => void; onConnect: () => void }
const OPTS_KEY = 'kbwd.screenOptions';

// The factory GIF is already 135×240 and within limits: keep every frame as AULA made it.
const FACTORY = '__factory';
// Quality levels trade frames (each ≈16 packets of raw pixels) against upload time.
// Frame reduction drops the least noticeable frames first, so Balanced looks close to Full.
const FACTORY_QUALITY = { full: MAX_FRAMES, balanced: 70, light: 40 } as const;
type Quality = keyof typeof FACTORY_QUALITY;
const FACTORY_FRAMES = 139;
const factoryOptions = (q: Quality): PrepareOptions =>
  ({ ...DEFAULT_OPTIONS, trimBorders: false, dedupe: 0, maxFrames: FACTORY_QUALITY[q], background: '#000000' });

const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);
const fmtKb = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

export function Screen({ transport, screen, onGrant, onConnect }: Props) {
  const usb = transport?.kind === 'usb';
  const [file, setFile] = useState<File | null>(null);
  const [o, setO] = useState<PrepareOptions>(() => loadJson(OPTS_KEY, DEFAULT_OPTIONS));
  const [result, setResult] = useState<{ frames: RgbaFrame[]; stats: PrepareStats } | null>(null);
  const [working, setWorking] = useState('');
  const [msg, setMsg] = useState('');
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sample, setSample] = useState<string | null>(null);
  const pickSample = (id: string) => { const x = SAMPLES.find((v) => v.id === id)!; setSample(id); setMsg(''); setFile(sampleFile(x)); };
  const pickFile = (f: File) => { setSample(null); setMsg(''); setFile(f); };
  const [quality, setQuality] = useState<Quality>('balanced');
  const [factory, setFactory] = useState<'checking' | 'saved' | 'bundled' | 'missing'>('checking');
  useEffect(() => { getFactoryGif().then((g) => setFactory(g?.from ?? 'missing')); }, []);
  // A picture opened with the installed app ("Open with" in the file manager) lands here.
  useEffect(() => {
    const take = () => { const f = takePendingImage(); if (f) { pickFile(f); setMsg(`Opened ${f.name}.`); } };
    take();
    return onPwaChange(take);
  }, []);
  const loadFactory = async () => {
    const g = await getFactoryGif();
    if (!g) { setFactory('missing'); return; }
    setSample(FACTORY); setFile(g.file);
    setMsg(usb ? 'Factory animation loaded. Choose Upload to keyboard to restore it.'
      : 'Factory animation loaded. Connect the USB cable to upload it.');
  };
  const pickFactory = async (f: File) => {
    try { await saveFactoryGif(f); setFactory('saved'); await loadFactory(); }
    catch (e) { setMsg('Couldn\'t use that file: ' + (e as Error).message + '.'); }
  };
  const clear = () => { setFile(null); setResult(null); setSample(null); setMsg(''); setO(DEFAULT_OPTIONS); saveJson(OPTS_KEY, DEFAULT_OPTIONS); };
  const set = (p: Partial<PrepareOptions>) => setO((x) => { const n = { ...x, ...p }; saveJson(OPTS_KEY, n); return n; });

  // Re-process whenever the file or options change (debounced).
  useEffect(() => {
    if (!file) return;
    let live = true;
    const t = setTimeout(async () => {
      setWorking('Processing…');
      try {
        const opts = sample === FACTORY ? factoryOptions(quality) : sample ? { ...o, trimBorders: false } : o;
        const r = await prepareInWorker(file, opts, (stage, d, n) => live && setWorking(`${stage} ${d}/${n}…`));
        if (live) { setResult(r); setMsg((m) => (m.startsWith('Couldn\'t process') ? '' : m)); }
      } catch (e) { if (live) setMsg('Couldn\'t process that file: ' + (e as Error).message); }
      finally { if (live) setWorking(''); }
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [file, o, sample, quality]);

  // Animated preview.
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    const fr = result?.frames;
    if (!ctx) return;
    if (!fr?.length) { ctx.clearRect(0, 0, SCREEN_W, SCREEN_H); return; }
    let i = 0, t: ReturnType<typeof setTimeout>;
    const img = new ImageData(SCREEN_W, SCREEN_H);
    const draw = () => {
      img.data.set(fr[i].rgba);
      ctx.putImageData(img, 0, 0);
      const d = fr[i].delayMs;
      i = (i + 1) % fr.length;
      if (fr.length > 1) t = setTimeout(draw, d);
    };
    draw();
    return () => clearTimeout(t);
  }, [result]);

  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([encodeGif(result.frames) as BlobPart], { type: 'image/gif' }));
    Object.assign(document.createElement('a'), { href: url, download: (file?.name.replace(/\.\w+$/, '') ?? 'screen') + '-s75.gif' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const upload = async () => {
    if (!screen || !result || !transport) return;
    setMsg(''); setProgress([0, result.stats.output.chunks]); setBusy('screen', true);
    try {
      await uploadScreen(transport, screen, screenImage(result.frames), (d, n) => setProgress([d, n]));
      setMsg('Uploaded. If the screen didn\'t change, switch the keyboard\'s screen to GIF mode.');
    } catch (e) { setMsg('Upload failed: ' + (e as Error).message); }
    finally { setProgress(null); setBusy('screen', false); }
  };

  const s = result?.stats;
  const cropping = o.fit === 'cover' || o.zoom > 1;
  // Why Upload is unavailable, shown beside the button instead of a silent disabled state.
  const blocked = !transport ? 'Connect the keyboard over USB to upload.' : !usb ? 'Uploading needs the USB cable.'
    : !screen ? (transport.mock ? 'The mock keyboard has no screen. Download the GIF to check the result.' : 'Grant screen access first (see the note above).')
    : !result ? (working ? 'Preparing…' : 'Pick an animation or drop an image first.') : null;
  const num = (e: Event) => Number((e.target as HTMLInputElement).value);
  const editorBlocked = !transport ? 'Connect the keyboard over USB to upload.' : !usb ? 'Uploading needs the USB cable.'
    : !screen ? (transport.mock ? 'The mock keyboard has no screen. Download the GIF to check the result.' : 'Grant screen access first (see the note above).') : null;
  const sendFrames = (frames: RgbaFrame[], onProgress: (d: number, n: number) => void) => uploadScreen(transport!, screen!, screenImage(frames), onProgress);

  return (
    <>
    <section class="card">
      <header class="row"><h2>Screen</h2><Tip label="About the screen">The screen is 135 × 240 pixels with 16-bit colour. Long GIFs take more packets and longer to upload; the stats under the preview show the count.</Tip><span class="badge" title="Encoding comes from the reverse-engineered vendor driver and hasn't been confirmed on hardware">experimental</span></header>
      <p class="muted small">Drop in any picture or GIF and the page fits it to the 135 × 240 screen. Everything happens in your browser.</p>

      {!transport && <p class="banner">No keyboard connected. You can prepare, draw and download here; <button class="primary" onClick={onConnect}>Connect Keyboard</button> over USB to upload.</p>}
      {transport && !usb && <p class="banner">Uploading needs the USB cable. You can still prepare and download a keyboard-ready GIF here.</p>}
      {usb && !screen && !transport.mock && (
        <p class="banner">This page can't reach the keyboard's screen interface yet. <button onClick={onGrant}>Grant screen access</button> and pick the keyboard again.</p>
      )}

      <InstallHint id="screen-files">Installed, this app shows up under "Open with" for pictures and GIFs in {getOS() === 'mac' ? 'Finder' : getOS() === 'windows' ? 'File Explorer' : 'your file manager'}, so you can send one to the screen without dragging it in.</InstallHint>

      <GifLibrary sample={sample} onSample={pickSample} onFile={pickFile} />

      <div class="screen-grid">
        <label class="preview drop" onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) pickFile(f); }}>
          <canvas ref={canvas} width={SCREEN_W} height={SCREEN_H} aria-label="Screen preview" />
          {!result && <span class="muted small">Drop an image or GIF<br />or click to choose</span>}
          {working && <span class="working small">{working}</span>}
          <input type="file" accept="image/*" hidden onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) pickFile(f); }} />
        </label>

        <div class="opts">
          <fieldset>
            <legend>Framing</legend>
            <label class="field"><span>Fit</span>
              <select value={o.fit} onChange={(e) => set({ fit: (e.target as HTMLSelectElement).value as PrepareOptions['fit'] })}>
                <option value="cover">Fill screen (crop)</option><option value="contain">Show whole image (bars)</option><option value="stretch">Stretch</option>
              </select>
            </label>
            <label class="field"><span>Rotate</span>
              <select value={o.rotate} onChange={(e) => set({ rotate: num(e) as PrepareOptions['rotate'] })}>
                <option value={0}>None</option><option value={90}>90° clockwise</option><option value={180}>180°</option><option value={270}>90° anticlockwise</option>
              </select>
            </label>
            <label class="field"><span>Zoom <b>{o.zoom.toFixed(1)}×</b></span>
              <input type="range" min={1} max={4} step={0.1} value={o.zoom} onInput={(e) => set({ zoom: num(e) })} /></label>
            {cropping && <>
              <label class="field"><span>Crop position ↔</span>
                <input type="range" min={0} max={1} step={0.01} value={o.focusX} onInput={(e) => set({ focusX: num(e) })} /></label>
              <label class="field"><span>Crop position ↕</span>
                <input type="range" min={0} max={1} step={0.01} value={o.focusY} onInput={(e) => set({ focusY: num(e) })} /></label>
            </>}
            <label class="check"><input type="checkbox" checked={o.trimBorders} onChange={(e) => set({ trimBorders: (e.target as HTMLInputElement).checked })} />
              <span>Auto-trim borders <span class="muted small">(removes solid bars)</span></span></label>
            <div class="field"><span>Background</span>
              <ColorField label="Background" value={o.background} onChange={(h) => set({ background: h })} /></div>
          </fieldset>

          <details class="more-opts">
          <summary>Animation and colour options</summary>
          <fieldset>
            <legend>Animation</legend>
            <label class="field"><span>Max frames <b>{o.maxFrames}</b> <span class="muted">· up to {chunkCount(o.maxFrames).toLocaleString()} packets</span></span>
              <input type="range" min={1} max={MAX_FRAMES} value={o.maxFrames} onInput={(e) => set({ maxFrames: num(e) })} /></label>
            <label class="field"><span>Speed</span>
              <select value={o.fixedDelayMs === null ? String(o.speed) : 'fixed'}
                onChange={(e) => { const v = (e.target as HTMLSelectElement).value; v === 'fixed' ? set({ fixedDelayMs: 100 }) : set({ speed: Number(v), fixedDelayMs: null }); }}>
                {[0.25, 0.5, 0.75, 1, 1.5, 2, 3].map((x) => <option key={x} value={String(x)}>{x}×{x === 1 ? ' (original)' : ''}</option>)}
                <option value="fixed">Fixed delay…</option>
              </select>
              {o.fixedDelayMs !== null && <span class="row"><input type="number" min={2} max={MAX_DELAY_MS} value={o.fixedDelayMs} style="width:5em"
                onInput={(e) => set({ fixedDelayMs: Math.min(MAX_DELAY_MS, Math.max(2, num(e) || 100)) })} /> ms per frame</span>}
            </label>
            <label class="field"><span>Merge similar frames <b>{o.dedupe === 0 ? 'off' : o.dedupe}</b></span>
              <input type="range" min={0} max={12} step={0.5} value={o.dedupe} onInput={(e) => set({ dedupe: num(e) })} /></label>
            <label class="field"><span>Frames longer than {MAX_DELAY_MS} ms</span>
              <select value={o.longFrames} onChange={(e) => set({ longFrames: (e.target as HTMLSelectElement).value as PrepareOptions['longFrames'] })}>
                <option value="split">Repeat frame (keep timing)</option><option value="clamp">Shorten to {MAX_DELAY_MS} ms</option>
              </select>
            </label>
          </fieldset>

          <fieldset>
            <legend>Colour</legend>
            <label class="check"><input type="checkbox" checked={o.dither} onChange={(e) => set({ dither: (e.target as HTMLInputElement).checked })} />
              <span>Dither <span class="muted small">(smoother gradients on the 16-bit screen)</span></span></label>
          </fieldset>
          </details>
          <button onClick={() => { setO(DEFAULT_OPTIONS); saveJson(OPTS_KEY, DEFAULT_OPTIONS); }}>Reset Options</button>
        </div>
      </div>

      {s && (
        <ul class="stats small">
          <li><b>Source</b> {s.source.width}×{s.source.height}, {s.source.frames} frame{s.source.frames === 1 ? '' : 's'}{s.source.frames > 1 && `, ${fmtMs(s.source.durationMs)}`}
            {s.source.decodedFrames < s.source.frames && ` (first ${s.source.decodedFrames} read)`}</li>
          {s.trimmed && <li><b>Trimmed</b> borders {s.trimmed.top}/{s.trimmed.right}/{s.trimmed.bottom}/{s.trimmed.left} px</li>}
          {s.duplicatesMerged > 0 && <li><b>Merged</b> {s.duplicatesMerged} near-duplicate frames</li>}
          {s.resampledFrom && <li><b>Reduced</b> {s.resampledFrom} → {s.output.frames} frames, same duration</li>}
          {s.longFramesSplit > 0 && <li><b>Repeated</b> {s.longFramesSplit} long frames to keep timing</li>}
          {s.longFramesClamped > 0 && <li><b>Shortened</b> {s.longFramesClamped} frames to {MAX_DELAY_MS} ms</li>}
          <li><b>Keyboard</b> {s.output.frames} frame{s.output.frames === 1 ? '' : 's'}{s.output.frames > 1 && `, ${fmtMs(s.output.durationMs)}`} · {fmtKb(s.output.bytes)} · {s.output.chunks} packets</li>
        </ul>
      )}

      {progress && <progress max={progress[1]} value={progress[0]} style="width:100%" />}
      <div class="row wrap" style="margin-top:12px">
        <button onClick={download} disabled={!result}>Download keyboard-ready GIF</button>
        <span class="spacer" />
        <Status msg={progress ? `Sending ${progress[0]} / ${progress[1]}…` : msg} fallback={blocked ?? 'Uploading replaces the current screen image.'} />
        <button class="primary big" onClick={upload} disabled={!result || !screen || !usb || !!progress || !!working}>Upload to keyboard</button>
      </div>

      <div class="reset-box">
        <div>
          <h3>Clear this editor</h3>
          <p class="muted small">Removes the loaded image here and puts every option back to its default. It doesn't change the keyboard.</p>
          <button onClick={clear} disabled={!file}>Clear Image &amp; Options</button>
        </div>
        <div class="factory">
          <h3>Restore AULA's factory animation <Tip label="About lighter versions">Lighter versions drop frames you'd barely notice and keep the timing, so they upload faster.</Tip></h3>
          {factory === 'checking' && <p class="muted small">Looking for it…</p>}
          {(factory === 'saved' || factory === 'bundled') && <>
            <p class="muted small">Loads the animation the keyboard shipped with ({factory === 'saved' ? 'saved in this browser' : 'included with this copy of the app'}),
              frame for frame, so you can upload it back.</p>
            <div class="field" style="margin-bottom:12px"><span>Upload quality</span>
              <div class="seg" role="radiogroup" aria-label="Factory animation quality">
                {(Object.keys(FACTORY_QUALITY) as Quality[]).map((q) => {
                  const fr = Math.min(FACTORY_FRAMES, FACTORY_QUALITY[q]);
                  return <button key={q} role="radio" aria-checked={quality === q} onClick={() => setQuality(q)}
                    title={`${fr} frames · ${chunkCount(fr).toLocaleString()} packets`}>
                    {q[0].toUpperCase() + q.slice(1)} · {chunkCount(fr).toLocaleString()}</button>;
                })}
              </div>
              <span class="muted small" style="text-transform:none;letter-spacing:0;font-weight:400">
                {quality === 'full' ? 'All 139 frames, exactly as shipped.'
                  : `${FACTORY_QUALITY[quality]} of 139 frames: the least noticeable ones are dropped and the timing is kept.`}</span>
            </div>
            <div class="row wrap">
              <button class="primary" onClick={loadFactory}>Load Factory Animation</button>
              {factory === 'saved' && <button class="x" onClick={() => forgetFactoryGif().then(() => getFactoryGif()).then((g) => setFactory(g?.from ?? 'missing'))}>Forget</button>}
            </div>
            <p class="legal">Animation © AULA, unmodified from AULA's driver. Not covered by this project's license; included only so owners can restore their keyboard. <a href="./third-party-licenses.txt" target="_blank" rel="noopener">Notice</a></p>
          </>}
          {factory === 'missing' && <>
            <p class="muted small">This copy of the app doesn't include the original animation. It's inside AULA's Windows driver, and you can add it once:</p>
            <ol class="small muted">
              <li>Download the S75 Pro driver from AULA and open it with an unzip tool that reads installers
                (for example <code>innoextract</code> or 7-Zip). Don't run it.</li>
              <li>Find <code>app/gif/S75Pro/0.gif</code> and choose it below. It stays in this browser.</li>
            </ol>
            <label class="button">Choose 0.gif…
              <input type="file" accept="image/gif" hidden onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) pickFactory(f); }} /></label>
          </>}
        </div>
      </div>
    </section>
    <ScreenEditor blocked={editorBlocked} send={sendFrames} />
    </>
  );
}
