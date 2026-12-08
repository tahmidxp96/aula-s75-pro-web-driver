import { Tip } from './tips';
import { Status } from './Status';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { uploadScreen } from '../core/screen';
import { MAX_DELAY_MS, MAX_FRAMES, SCREEN_H, SCREEN_W, chunkCount } from '../protocol/s75pro/screen';
import { DEFAULT_OPTIONS, encodeGif, prepareInWorker, sampleFile, screenImage, type PrepareOptions, type PrepareStats, type RgbaFrame, type Sample } from '../media';
import { loadJson, saveJson } from './storage';
import { Icon } from './icons';
import { ColorField } from './ColorField';
import { GifLibrary, type LibrarySource } from './GifLibrary';
import { forgetFactoryGif, getFactoryGif, saveFactoryGif } from './factoryGif';
import { ScreenEditor } from './ScreenEditor';
import { InstallHint } from './InstallHint';
import { onPwaChange, setBusy, takePendingImage } from '../core/pwa';
import { getOS } from '../core/platform';
import { Board3D, SCREEN_FOCUS, ViewSwitch, useBoardView } from './Board3D';

// Works without a keyboard too (prepare, edit, download); uploading needs one over USB.
interface Props { transport?: Transport; screen?: HIDDevice; onGrant: () => void; onConnect: () => void }
const OPTS_KEY = 'kbwd.screenOptions';
const SRC_KEY = 'kbwd.screenSource';
const DEDUPE_FIX_KEY = 'kbwd.dedupeOffByDefault';
type Source = LibrarySource | 'file' | 'draw' | 'factory';
const SOURCES: [Source, string][] = [['builtin', 'Built-in'], ['file', 'My file'], ['giphy', 'GIPHY'], ['url', 'Link'], ['draw', 'Draw'], ['factory', 'Factory']];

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
  const [src, setSrcState] = useState<Source>(() => { const v = loadJson<string>(SRC_KEY, 'builtin'); return SOURCES.some(([id]) => id === v) ? v as Source : 'builtin'; });
  const [file, setFile] = useState<File | null>(null);
  const [o, setO] = useState<PrepareOptions>(() => {
    const v = loadJson(OPTS_KEY, DEFAULT_OPTIONS);
    // Saved before merging was turned off by default: drop the old default of 2, once.
    if (v.dedupe === 2 && !loadJson(DEDUPE_FIX_KEY, false)) { v.dedupe = 0; saveJson(OPTS_KEY, v); }
    saveJson(DEDUPE_FIX_KEY, true);
    return v;
  });
  const [result, setResult] = useState<{ frames: RgbaFrame[]; stats: PrepareStats } | null>(null);
  const [view] = useBoardView();
  const on3d = view === '3d' && !!result;
  const [drawn, setDrawn] = useState<RgbaFrame[]>([]);
  const drawReset = useRef<(() => void) | null>(null);
  const [working, setWorking] = useState('');
  const [msg, setMsg] = useState('');
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null); // the same picture on the 3D board's screen
  const [sample, setSample] = useState<string | null>(null);
  const [name, setName] = useState('');
  const pickSample = (x: Sample) => { setSample(x.id); setName(x.name); setMsg(''); setFile(sampleFile(x)); };
  const pickFile = (f: File) => { setSample(null); setName(f.name); setMsg(''); setFile(f); };
  const [quality, setQuality] = useState<Quality>('balanced');
  const [factory, setFactory] = useState<'checking' | 'saved' | 'bundled' | 'missing'>('checking');
  useEffect(() => { getFactoryGif().then((g) => setFactory(g?.from ?? 'missing')); }, []);
  const setSrc = (v: Source) => { setSrcState(v); saveJson(SRC_KEY, v); setMsg(''); };
  // A picture opened with the installed app ("Open with" in the file manager) lands here.
  useEffect(() => {
    const take = () => { const f = takePendingImage(); if (f) { setSrc('file'); pickFile(f); setMsg(`Opened ${f.name}.`); } };
    take();
    return onPwaChange(take);
  }, []);
  const loadFactory = async () => {
    const g = await getFactoryGif();
    if (!g) { setFactory('missing'); return; }
    setSample(FACTORY); setName('AULA factory animation'); setFile(g.file);
  };
  // Opening the Factory tab loads the animation straight away, so the preview shows it.
  useEffect(() => { if (src === 'factory' && (factory === 'saved' || factory === 'bundled') && sample !== FACTORY) loadFactory(); }, [src, factory]);
  const pickFactory = async (f: File) => {
    try { await saveFactoryGif(f); setFactory('saved'); await loadFactory(); }
    catch (e) { setMsg('Couldn\'t use that file: ' + (e as Error).message + '.'); }
  };
  const resetOptions = () => { setO(DEFAULT_OPTIONS); saveJson(OPTS_KEY, DEFAULT_OPTIONS); };
  const startOver = () => {
    if (src === 'draw') { drawReset.current?.(); return; }
    setFile(null); setResult(null); setSample(null); setName(''); setMsg(''); resetOptions();
  };
  const set = (p: Partial<PrepareOptions>) => setO((x) => { const n = { ...x, ...p }; saveJson(OPTS_KEY, n); return n; });

  // Re-process whenever the file or options change (debounced).
  useEffect(() => {
    if (!file) return;
    let live = true;
    const t = setTimeout(async () => {
      setWorking('Processing…');
      try {
        // Built-ins are drawn at the screen's size, frame by frame: your own pictures' adjustments don't apply,
        // and merging similar frames would freeze slow motion (Orbits went from 60 frames to 6). Dithering stays on.
        const opts = sample === FACTORY ? factoryOptions(quality) : sample ? { ...DEFAULT_OPTIONS, trimBorders: false, dedupe: 0, dither: true } : o;
        const r = await prepareInWorker(file, opts, (stage, d, n) => live && setWorking(`${stage} ${d}/${n}…`));
        if (live) { setResult(r); setMsg((m) => (m.startsWith('Couldn\'t process') ? '' : m)); }
      } catch (e) { if (live) setMsg('Couldn\'t process that file: ' + (e as Error).message); }
      finally { if (live) setWorking(''); }
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [file, o, sample, quality]);

  // Animated preview (the Draw tab shows its own canvas instead).
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    const fr = result?.frames;
    if (!ctx) return;
    if (!fr?.length) { ctx.clearRect(0, 0, SCREEN_W, SCREEN_H); return; }
    const mctx = () => mini.current?.getContext('2d');
    let i = 0, t: ReturnType<typeof setTimeout>;
    const img = new ImageData(SCREEN_W, SCREEN_H);
    const draw = () => {
      img.data.set(fr[i].rgba);
      ctx.putImageData(img, 0, 0);
      mctx()?.putImageData(img, 0, 0);
      const d = fr[i].delayMs;
      i = (i + 1) % fr.length;
      if (fr.length > 1) t = setTimeout(draw, d);
    };
    draw();
    return () => clearTimeout(t);
  }, [result, src === 'draw', on3d]);

  // What Download and Upload send: the drawing on the Draw tab, the prepared picture elsewhere.
  const drawing = src === 'draw';
  const out = drawing ? drawn : result?.frames ?? null;
  const outName = drawing ? 'My drawing' : name;
  const download = () => {
    if (!out?.length) return;
    const url = URL.createObjectURL(new Blob([encodeGif(out) as BlobPart], { type: 'image/gif' }));
    const base = drawing ? 'my-screen' : sample && sample !== FACTORY ? sample : (file?.name.replace(/\.\w+$/, '') ?? 'screen');
    Object.assign(document.createElement('a'), { href: url, download: base + '-s75.gif' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const upload = async () => {
    if (!screen || !out?.length || !transport) return;
    setMsg(''); setProgress([0, chunkCount(out.length)]); setBusy('screen', true);
    try {
      await uploadScreen(transport, screen, screenImage(out), (d, n) => setProgress([d, n]));
      setMsg('Uploaded. If the screen didn\'t change, switch the keyboard\'s screen to GIF mode.');
    } catch (e) { setMsg('Upload failed: ' + (e as Error).message); }
    finally { setProgress(null); setBusy('screen', false); }
  };

  const s = drawing ? null : result?.stats;
  const cropping = o.fit === 'cover' || o.zoom > 1;
  // Framing options only change your own pictures: built-ins are drawn to size and the factory GIF is kept as shipped.
  const adjustable = !drawing && !!file && !sample;
  // Why Upload is unavailable, shown beside the button instead of a silent disabled state.
  const blocked = !transport ? 'Connect the keyboard over USB to upload.' : !usb ? 'Uploading needs the USB cable.'
    : !screen ? (transport.mock ? 'The demo keyboard has no screen. Download the GIF to check the result.' : 'Grant screen access first (see the note above).')
    : !out?.length ? (working ? 'Preparing…' : 'Pick something to show first.') : null;
  const num = (e: Event) => Number((e.target as HTMLInputElement).value);
  const outMs = out?.reduce((a, f) => a + f.delayMs, 0) ?? 0;
  const summary = out?.length
    ? `${outName ? outName + ' · ' : ''}${out.length} frame${out.length === 1 ? '' : 's'}${out.length > 1 ? ` · ${fmtMs(outMs)}` : ''} · ${chunkCount(out.length).toLocaleString()} packets`
    : '';
  const ready = !!out?.length;

  const fileInput = (
    <input type="file" accept="image/*" hidden onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) pickFile(f); (e.target as HTMLInputElement).value = ''; }} />
  );

  return (
    <section class="card screen-card">
      {!transport && <p class="banner">No keyboard connected. You can prepare, draw and download here; <button class="primary" onClick={onConnect}>Connect Keyboard</button> over USB to upload.</p>}
      {transport && !usb && <p class="banner">Uploading needs the USB cable. You can still prepare and download a keyboard-ready GIF here.</p>}
      {usb && !screen && !transport.mock && (
        <p class="banner">This page can't reach the keyboard's screen interface yet. <button onClick={onGrant}>Grant screen access</button> and pick the keyboard again.</p>
      )}

      <div class="row wrap screen-tabs">
        <div class="seg" role="tablist" aria-label="What to show">
          {SOURCES.map(([id, l]) => (
            <button key={id} role="tab" aria-selected={src === id} onClick={() => setSrc(id)}>{l}</button>
          ))}
        </div>
        <span class="spacer" />
        <Tip label="About the screen">The screen is 135 × 240 pixels with 16-bit colour. Longer animations take more packets and longer to upload. Everything is prepared in your browser.</Tip>
        <span class="badge" title="Encoding comes from the reverse-engineered vendor driver and hasn't been confirmed on hardware">experimental</span>
      </div>

      <div class="screen-work">
        {drawing ? <ScreenEditor onFrames={setDrawn} resetRef={drawReset} busy={!!progress} /> : <>
          <div class="screen-side">
            <label class="preview drop" onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) { setSrc('file'); pickFile(f); } }}>
              <canvas ref={canvas} width={SCREEN_W} height={SCREEN_H} aria-label="Screen preview" hidden={on3d} />
              {on3d && <Board3D focus={SCREEN_FOCUS} class="framed" screen={<canvas ref={mini} width={SCREEN_W} height={SCREEN_H} />} />}
              {!result && <span class="muted small">Pick something on the right,<br />or drop a picture here</span>}
              {working && <span class="working small">{working}</span>}
              {fileInput}
            </label>
            {result && <p class="deck-caption screen-view"><span>{on3d ? 'On the keyboard' : 'The screen alone'}</span><ViewSwitch /></p>}

            {adjustable && <div class="adjust">
              <div class="seg" role="radiogroup" aria-label="Fit">
                {([['cover', 'Fill'], ['contain', 'Whole'], ['stretch', 'Stretch']] as [PrepareOptions['fit'], string][]).map(([v, l]) => (
                  <button key={v} role="radio" aria-checked={o.fit === v} onClick={() => set({ fit: v })}
                    title={v === 'cover' ? 'Fill the screen and crop the rest' : v === 'contain' ? 'Show the whole picture, with bars' : 'Stretch to the screen'}>{l}</button>
                ))}
              </div>
              <details class="more-opts">
                <summary>More adjustments</summary>
                <fieldset>
                  <legend>Framing</legend>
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
                  <label class="field"><span>Merge similar frames <b>{o.dedupe === 0 ? 'off' : o.dedupe}</b> <span class="muted">· fewer packets, but slow motion can stutter</span></span>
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
                <button class="x" onClick={resetOptions}>Reset adjustments</button>
              </details>
            </div>}

            {s && (
              <details class="stats-box">
                <summary class="small muted">What changed</summary>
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
              </details>
            )}
          </div>

          <div class="screen-panel">
            {(src === 'builtin' || src === 'giphy' || src === 'url') && <GifLibrary src={src} sample={sample} onSample={pickSample} onFile={pickFile} />}

            {src === 'file' && <div class="file-panel">
              <label class="dropzone" onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) pickFile(f); }}>
                <Icon name="download" size={22} />
                <b>Drop a picture or GIF here</b>
                <span class="muted small">PNG, JPG, GIF, WebP… It's fitted to the 135 × 240 screen in your browser.</span>
                <span class="button primary">Choose a file…</span>
                {fileInput}
              </label>
              {file && !sample && <p class="small muted">Loaded <b>{file.name}</b>. Use Fill, Whole and Stretch under the preview to frame it.</p>}
              <InstallHint id="screen-files">Installed, this app shows up under "Open with" for pictures and GIFs in {getOS() === 'mac' ? 'Finder' : getOS() === 'windows' ? 'File Explorer' : 'your file manager'}, so you can send one to the screen without dragging it in.</InstallHint>
            </div>}

            {src === 'factory' && <div class="factory">
              <h3>AULA's factory animation <Tip label="About lighter versions">Lighter versions drop frames you'd barely notice and keep the timing, so they upload faster.</Tip></h3>
              {factory === 'checking' && <p class="muted small">Looking for it…</p>}
              {(factory === 'saved' || factory === 'bundled') && <>
                <p class="muted small">The animation the keyboard shipped with ({factory === 'saved' ? 'saved in this browser' : 'included with this copy of the app'}), frame for frame. Upload it to put the keyboard back the way it came.</p>
                <div class="field"><span>Upload quality</span>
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
                {factory === 'saved' && <button class="x" onClick={() => forgetFactoryGif().then(() => getFactoryGif()).then((g) => setFactory(g?.from ?? 'missing'))}>Forget the saved copy</button>}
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
            </div>}
          </div>
        </>}
      </div>

      {progress && <progress max={progress[1]} value={progress[0]} style="width:100%" />}
      <div class={`row screen-bar${ready ? ' apply-bar' : ''}`}>
        <div class="screen-bar-text">
          {summary && <b class="small">{summary}</b>}
          <Status msg={progress ? `Sending ${progress[0]} / ${progress[1]}…` : msg} fallback={blocked ?? 'Uploading replaces the current screen image.'} />
        </div>
        <span class="spacer" />
        <button class="x" onClick={startOver} disabled={drawing ? false : !file}>Start over</button>
        <button onClick={download} disabled={!ready} aria-label="Download keyboard-ready GIF" title="Download keyboard-ready GIF"><Icon name="download" size={16} /><span class="long"> GIF</span></button>
        <button class="primary big" onClick={upload} disabled={!ready || !screen || !usb || !!progress || (!drawing && !!working)}>Upload<span class="long"> to keyboard</span></button>
      </div>
    </section>
  );
}
