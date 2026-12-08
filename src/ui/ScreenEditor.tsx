import { useEffect, useRef, useState } from 'preact/hooks';
import { MAX_FRAMES, SCREEN_H, SCREEN_W, chunkCount } from '../protocol/s75pro/screen';
import { encodeGif, type RgbaFrame } from '../media';
import { ColorField } from './ColorField';
import { Status } from './Status';
import { Tip } from './tips';
import { setBusy } from '../core/pwa';

// Draw your own screen animation: brush, eraser, text and pictures, frame by frame.
// AULA's editor allows 30–500 ms per frame; the keyboard stores delays in 2 ms steps.
export const MIN_DELAY = 30, MAX_DELAY = 500;
export const clampDelay = (ms: number) => Math.min(MAX_DELAY, Math.max(MIN_DELAY, Math.round(ms) || 100));

const STORE = 'kbwd.screenDraft';
const PX = SCREEN_W * SCREEN_H * 4;
const SIZES = [{ px: 2, name: 'Fine' }, { px: 5, name: 'Medium' }, { px: 10, name: 'Thick' }];
type Tool = 'brush' | 'eraser' | 'text';
interface EFrame { id: number; rgba: Uint8ClampedArray; delay: number }

let nextId = 1;
const blank = (bg = '#000000', delay = 100): EFrame => {
  const rgba = new Uint8ClampedArray(PX);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
  for (let i = 0; i < PX; i += 4) { rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255; }
  return { id: nextId++, rgba, delay };
};

const scratch = () => Object.assign(document.createElement('canvas'), { width: SCREEN_W, height: SCREEN_H });
const toPng = (f: EFrame) => { const c = scratch(); c.getContext('2d')!.putImageData(new ImageData(f.rgba.slice(), SCREEN_W, SCREEN_H), 0, 0); return c.toDataURL('image/png'); };
async function fromPng(url: string): Promise<Uint8ClampedArray> {
  const img = new Image(); img.src = url; await img.decode();
  const c = scratch(), g = c.getContext('2d')!; g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, SCREEN_W, SCREEN_H).data;
}

interface Props {
  /** Why uploading isn't possible right now, or null. */
  blocked: string | null;
  send: (frames: RgbaFrame[], onProgress: (done: number, total: number) => void) => Promise<void>;
}

export function ScreenEditor({ blocked, send }: Props) {
  const [frames, setFrames] = useState<EFrame[]>(() => [blank()]);
  const [cur, setCur] = useState(0);
  const [tool, setTool] = useState<Tool>('brush');
  const [color, setColor] = useState('#ffffff');
  const [size, setSize] = useState(5);
  const [text, setText] = useState('Hello');
  const [font, setFont] = useState(28);
  const [bold, setBold] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [msg, setMsg] = useState('');
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const undo = useRef<{ id: number; rgba: Uint8ClampedArray }[]>([]);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  const loaded = useRef(false);
  const frame = frames[Math.min(cur, frames.length - 1)];
  const ctx = () => canvas.current!.getContext('2d', { willReadFrequently: true })!;

  // Restore the last draft from this browser.
  useEffect(() => {
    (async () => {
      try {
        const v = JSON.parse(localStorage.getItem(STORE) ?? 'null');
        if (Array.isArray(v?.frames) && v.frames.length) {
          const fr = await Promise.all(v.frames.slice(0, MAX_FRAMES).map(async (f: { png: string; delay: number }) =>
            ({ id: nextId++, rgba: await fromPng(f.png), delay: clampDelay(f.delay) })));
          setFrames(fr);
        }
      } catch {}
      loaded.current = true;
    })();
  }, []);

  // Save the draft (debounced). Very long animations may not fit in browser storage.
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => {
      try { localStorage.setItem(STORE, JSON.stringify({ frames: frames.map((f) => ({ png: toPng(f), delay: f.delay })) })); }
      catch { setMsg('This animation is too big to keep in the browser. Download the GIF to keep a copy.'); }
    }, 800);
    return () => clearTimeout(t);
  }, [frames]);

  // Show the selected frame, or play them all.
  useEffect(() => {
    if (!canvas.current) return;
    if (!playing) { ctx().putImageData(new ImageData(frame.rgba.slice(), SCREEN_W, SCREEN_H), 0, 0); return; }
    let i = 0, t: ReturnType<typeof setTimeout>;
    const step = () => { const f = frames[i]; ctx().putImageData(new ImageData(f.rgba.slice(), SCREEN_W, SCREEN_H), 0, 0); i = (i + 1) % frames.length; t = setTimeout(step, f.delay); };
    step();
    return () => clearTimeout(t);
  }, [frame, playing, frames]);

  const update = (fn: (f: EFrame[]) => EFrame[]) => setFrames((f) => fn(f));
  const remember = () => { undo.current = [...undo.current.slice(-24), { id: frame.id, rgba: frame.rgba.slice() }]; };
  const commitCanvas = () => {
    const rgba = ctx().getImageData(0, 0, SCREEN_W, SCREEN_H).data;
    const id = frame.id;
    update((f) => f.map((x) => (x.id === id ? { ...x, rgba } : x)));
  };
  const undoLast = () => {
    const u = undo.current.pop();
    if (!u) return;
    update((f) => f.map((x) => (x.id === u.id ? { ...x, rgba: u.rgba } : x)));
    const i = frames.findIndex((x) => x.id === u.id); if (i >= 0) setCur(i);
  };

  const point = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SCREEN_W, y: ((e.clientY - r.top) / r.height) * SCREEN_H };
  };
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const g = ctx();
    g.strokeStyle = tool === 'eraser' ? '#000000' : color; g.lineWidth = size; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x + 0.01, b.y); g.stroke();
  };
  const onDown = (e: PointerEvent) => {
    if (playing) return;
    e.preventDefault();
    const p = point(e);
    remember();
    if (tool === 'text') {
      if (!text.trim()) { setMsg('Type some text first.'); undo.current.pop(); return; }
      const g = ctx();
      g.fillStyle = color; g.font = `${bold ? '700 ' : ''}${font}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, p.x, p.y);
      commitCanvas();
      return;
    }
    (e.target as Element).setPointerCapture(e.pointerId);
    drawing.current = p; line(p, p);
  };
  const onMove = (e: PointerEvent) => { if (!drawing.current) return; const p = point(e); line(drawing.current, p); drawing.current = p; };
  const onUp = () => { if (drawing.current) { drawing.current = null; commitCanvas(); } };

  const fillFrame = () => { remember(); const g = ctx(); g.fillStyle = color; g.fillRect(0, 0, SCREEN_W, SCREEN_H); commitCanvas(); };
  const addPicture = async (file: File) => {
    try {
      const bmp = await createImageBitmap(file);
      const c = scratch(), g = c.getContext('2d')!;
      const s = Math.max(SCREEN_W / bmp.width, SCREEN_H / bmp.height); // fill the screen, crop the rest
      g.drawImage(bmp, (SCREEN_W - bmp.width * s) / 2, (SCREEN_H - bmp.height * s) / 2, bmp.width * s, bmp.height * s);
      const f: EFrame = { id: nextId++, rgba: g.getImageData(0, 0, SCREEN_W, SCREEN_H).data, delay: frame.delay };
      insert(f);
    } catch { setMsg('Couldn\'t open that picture.'); }
  };
  const insert = (f: EFrame) => {
    if (frames.length >= MAX_FRAMES) { setMsg(`The keyboard holds at most ${MAX_FRAMES} frames.`); return; }
    const at = cur + 1;
    update((x) => [...x.slice(0, at), f, ...x.slice(at)]);
    setCur(at);
  };
  const remove = () => {
    if (frames.length === 1) { remember(); update(() => [blank('#000000', frame.delay)]); return; }
    update((x) => x.filter((_, i) => i !== cur)); setCur(Math.max(0, cur - 1));
  };
  const move = (d: -1 | 1) => {
    const j = cur + d; if (j < 0 || j >= frames.length) return;
    update((x) => { const y = x.slice(); [y[cur], y[j]] = [y[j], y[cur]]; return y; }); setCur(j);
  };
  const setDelay = (ms: number, everyFrame = false) => update((x) => x.map((f, i) => (everyFrame || i === cur ? { ...f, delay: clampDelay(ms) } : f)));
  const clearAll = () => { if (confirm('Delete every frame of this drawing?')) { undo.current = []; update(() => [blank()]); setCur(0); } };

  const out = (): RgbaFrame[] => frames.map((f) => ({ rgba: f.rgba, delayMs: f.delay }));
  const download = () => {
    const url = URL.createObjectURL(new Blob([encodeGif(out()) as BlobPart], { type: 'image/gif' }));
    Object.assign(document.createElement('a'), { href: url, download: 'my-screen-s75.gif' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const upload = async () => {
    setMsg(''); setPlaying(false); setBusy('screen-editor', true);
    try { await send(out(), (d, n) => setProgress([d, n])); setMsg('Uploaded. If the screen didn\'t change, switch the keyboard\'s screen to GIF mode.'); }
    catch (e) { setMsg('Upload failed: ' + (e as Error).message); }
    finally { setProgress(null); setBusy('screen-editor', false); }
  };

  const total = frames.reduce((a, f) => a + f.delay, 0);
  const num = (e: Event) => Number((e.target as HTMLInputElement).value);

  return (
    <section class="card">
      <header class="row">
        <h2>Draw your own</h2>
        <Tip label="About the screen editor">Paint, write text or drop in pictures, one frame at a time, then upload the result. Your drawing is kept in this browser, so you can come back to it.</Tip>
      </header>
      <p class="muted small">Make a picture or a short animation for the screen, frame by frame.</p>

      <div class="screen-grid">
        <div class="editor-stage">
          <div class="preview">
            <canvas ref={canvas} width={SCREEN_W} height={SCREEN_H} class={`draw ${tool}`} aria-label={`Frame ${cur + 1} of ${frames.length}`}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
          </div>
          <div class="row wrap" style="justify-content:center">
            <button onClick={undoLast} disabled={!undo.current.length || playing}>Undo</button>
            <button onClick={() => setPlaying((p) => !p)} disabled={frames.length < 2}>{playing ? 'Stop preview' : 'Play preview'}</button>
          </div>
        </div>

        <div class="opts">
          <fieldset>
            <legend>Draw</legend>
            <div class="seg" role="radiogroup" aria-label="Tool">
              {([['brush', 'Brush'], ['eraser', 'Eraser'], ['text', 'Text']] as [Tool, string][]).map(([t, n]) => (
                <button key={t} role="radio" aria-checked={tool === t} onClick={() => setTool(t)}>{n}</button>))}
            </div>
            <div class="field"><span>Colour</span><ColorField label="Drawing colour" value={color} onChange={setColor} /></div>
            {tool !== 'text' && <div class="field"><span>Size</span>
              <div class="seg" role="radiogroup" aria-label="Brush size">
                {SIZES.map((s) => <button key={s.px} role="radio" aria-checked={size === s.px} onClick={() => setSize(s.px)}>{s.name}</button>)}
              </div></div>}
            {tool === 'text' && <>
              <label class="field"><span>Text</span>
                <input class="text" value={text} maxLength={40} onInput={(e) => setText((e.target as HTMLInputElement).value)} /></label>
              <label class="field"><span>Font size <b>{font}</b></span>
                <input type="range" min={10} max={72} value={font} onInput={(e) => setFont(num(e))} /></label>
              <label class="check"><input type="checkbox" checked={bold} onChange={(e) => setBold((e.target as HTMLInputElement).checked)} /><span>Bold</span></label>
              <p class="muted small">Click the screen where the middle of the text should go.</p>
            </>}
            <div class="row wrap">
              <button onClick={fillFrame}>Fill frame with colour</button>
              <label class="button">Add picture…<input type="file" accept="image/*" hidden
                onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) addPicture(f); (e.target as HTMLInputElement).value = ''; }} /></label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Frame {cur + 1} of {frames.length}</legend>
            <label class="field"><span>Show for <b>{frame.delay}</b> ms</span>
              <input type="range" min={MIN_DELAY} max={MAX_DELAY} step={10} value={frame.delay} onInput={(e) => setDelay(num(e))} /></label>
            <div class="row wrap">
              <button onClick={() => setDelay(frame.delay, true)} disabled={frames.length < 2}>Use for every frame</button>
              <button onClick={() => insert(blank('#000000', frame.delay))}>New frame</button>
              <button onClick={() => insert({ ...frame, id: nextId++, rgba: frame.rgba.slice() })}>Copy frame</button>
              <button onClick={remove}>Delete frame</button>
              <button onClick={() => move(-1)} disabled={cur === 0} aria-label="Move frame earlier">◀</button>
              <button onClick={() => move(1)} disabled={cur === frames.length - 1} aria-label="Move frame later">▶</button>
            </div>
          </fieldset>
        </div>
      </div>

      <div class="frame-strip" role="listbox" aria-label="Frames">
        {frames.map((f, i) => (
          <button key={f.id} role="option" aria-selected={i === cur} class={i === cur ? 'sel' : ''} onClick={() => { setPlaying(false); setCur(i); }}
            aria-label={`Frame ${i + 1}, ${f.delay} ms`}>
            <canvas width={SCREEN_W} height={SCREEN_H} ref={(c) => { c?.getContext('2d')!.putImageData(new ImageData(f.rgba.slice(), SCREEN_W, SCREEN_H), 0, 0); }} />
            <span>{f.delay}</span>
          </button>
        ))}
      </div>
      <p class="muted small">{frames.length} frame{frames.length === 1 ? '' : 's'} · {(total / 1000).toFixed(1)} s · {chunkCount(frames.length).toLocaleString()} packets to upload. The number under each frame is its time in ms.</p>

      {progress && <progress max={progress[1]} value={progress[0]} style="width:100%" />}
      <div class="row wrap apply-bar">
        <button onClick={download}>Download GIF</button>
        <button onClick={clearAll}>Start over</button>
        <span class="spacer" />
        <Status msg={progress ? `Sending ${progress[0]} / ${progress[1]}…` : msg} fallback={blocked ?? 'Uploading replaces the current screen image.'} />
        <button class="primary big" onClick={upload} disabled={!!blocked || !!progress}>Upload to keyboard</button>
      </div>
    </section>
  );
}
