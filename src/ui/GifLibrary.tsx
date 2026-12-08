import { useEffect, useRef, useState } from 'preact/hooks';
import { SAMPLES, type Sample } from '../media';
import { SAMPLE_GROUPS } from '../media/samples';
import { SCREEN_H, SCREEN_W } from '../protocol/s75pro/screen';

export type LibrarySource = 'builtin' | 'giphy' | 'url';
interface Props { src: LibrarySource; sample: string | null; onSample: (id: string) => void; onFile: (f: File) => void }
const GROUP_KEY = 'kbwd.sampleGroup';

const KEY_STORE = 'kbwd.giphyKey';
const TOPICS: [string, string][] = [
  ['Trending', ''], ['Classic memes', 'classic meme'], ['Keyboard', 'keyboard'], ['Typing fast', 'typing fast'],
  ['Keyboard cat', 'keyboard cat'], ['Hacker', 'hacker typing'], ['Computer rage', 'computer rage'], ['This is fine', 'this is fine'],
  ['Mind blown', 'mind blown'], ['Mic drop', 'mic drop'], ['Dancing', 'dancing'], ['Nope', 'nope'],
];

interface GiphyGif { id: string; title: string; images: { fixed_width_small: { url: string }; downsized: { url: string }; original: { url: string } } }

/** Animated thumbnail: one still frame. It plays while the pointer moves over it (pointermove,
 *  so thumbnails sliding under a still pointer don't flicker) and keeps playing while selected,
 *  so a tap on a touch screen shows the animation too. */
function Thumb({ s, active }: { s: Sample; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);
  const playing = useRef(false);
  const draw = (t: number) => { const g = ref.current?.getContext('2d'); if (g) { g.clearRect(0, 0, SCREEN_W, SCREEN_H); s.draw(g, t); } };
  const play = () => {
    if (playing.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    playing.current = true;
    const t0 = performance.now(), loop = s.frames * s.delayMs;
    const step = (now: number) => { draw(((now - t0) % loop) / loop); raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  const stop = () => { playing.current = false; cancelAnimationFrame(raf.current); draw(.35); };
  useEffect(() => { draw(.35); return () => cancelAnimationFrame(raf.current); }, []);
  useEffect(() => { active ? play() : stop(); }, [active]);
  return <canvas ref={ref} width={SCREEN_W} height={SCREEN_H} onPointerMove={play} onPointerLeave={() => { if (!active) stop(); }} aria-hidden="true" />;
}

/** The built-in animations: one category at a time, picked with chips. */
function Builtin({ sample, onSample }: { sample: string | null; onSample: (id: string) => void }) {
  const [group, setGroup] = useState<string>(() => {
    const own = SAMPLES.find((x) => x.id === sample)?.group;
    try { return own ?? localStorage.getItem(GROUP_KEY) ?? 'puns'; } catch { return own ?? 'puns'; }
  });
  const pick = (g: string) => { setGroup(g); try { localStorage.setItem(GROUP_KEY, g); } catch {} };
  const items = SAMPLES.filter((x) => (x.group ?? 'puns') === group);
  return <>
    <div class="chips" role="group" aria-label="Animation category">
      {SAMPLE_GROUPS.map(([gid, label]) => (
        <button key={gid} class={`chip-btn${group === gid ? ' on' : ''}`} aria-pressed={group === gid} onClick={() => pick(gid)}>
          {label} <span class="chip-n">{SAMPLES.filter((x) => (x.group ?? 'puns') === gid).length}</span></button>
      ))}
    </div>
    <div class="sample-grid" key={group}>
      {items.map((x) => (
        <button key={x.id} class={`sample${sample === x.id ? ' on' : ''}`} aria-pressed={sample === x.id} onClick={() => onSample(x.id)}>
          <Thumb s={x} active={sample === x.id} /><span>{x.name}</span>
        </button>
      ))}
    </div>
  </>;
}

async function fetchGif(url: string, name: string): Promise<File> {
  const r = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(`the server answered ${r.status}`);
  const b = await r.blob();
  if (!b.type.startsWith('image/')) throw new Error('that link isn\'t an image');
  return new File([b], name, { type: b.type });
}

export function GifLibrary({ src, sample, onSample, onFile }: Props) {
  const [apiKey, setApiKey] = useState(() => { try { return localStorage.getItem(KEY_STORE) ?? ''; } catch { return ''; } });
  const [draftKey, setDraftKey] = useState('');
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('Trending');
  const [gifs, setGifs] = useState<GiphyGif[]>([]);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [picked, setPicked] = useState('');
  const [url, setUrl] = useState('');

  const saveKey = (k: string) => { setApiKey(k); try { k ? localStorage.setItem(KEY_STORE, k) : localStorage.removeItem(KEY_STORE); } catch {} };

  const search = async (term: string, label: string) => {
    if (!apiKey) return;
    setTopic(label); setErr(''); setBusy('Searching…');
    try {
      const p = new URLSearchParams({ api_key: apiKey, limit: '24', rating: 'pg' });
      if (term) p.set('q', term.slice(0, 50));
      const r = await fetch(`https://api.giphy.com/v1/gifs/${term ? 'search' : 'trending'}?${p}`, { referrerPolicy: 'no-referrer' });
      if (r.status === 401 || r.status === 403) throw new Error('GIPHY rejected the API key. Check it and try again.');
      if (r.status === 429) throw new Error('GIPHY\'s free keys allow 100 searches an hour. Try again later.');
      if (!r.ok) throw new Error(`GIPHY answered ${r.status}.`);
      const j = await r.json();
      setGifs(j.data ?? []);
      if (!j.data?.length) setErr('Nothing found. Try another word.');
    } catch (e) { setErr((e as Error).message); setGifs([]); }
    finally { setBusy(''); }
  };
  useEffect(() => { if (src === 'giphy' && apiKey && !gifs.length) search('', 'Trending'); }, [src, apiKey]);

  const pickGif = async (g: GiphyGif) => {
    setErr(''); setBusy('Loading GIF…'); setPicked(g.id);
    try { onFile(await fetchGif(g.images.downsized.url || g.images.original.url, `giphy-${g.id}.gif`)); }
    catch (e) { setErr('Couldn\'t load that GIF: ' + (e as Error).message); }
    finally { setBusy(''); }
  };
  const loadUrl = async () => {
    setErr(''); setBusy('Loading…');
    try {
      const u = new URL(url.trim());
      if (u.protocol !== 'https:') throw new Error('use an https:// link');
      onFile(await fetchGif(u.href, u.pathname.split('/').pop() || 'image.gif'));
    } catch (e) {
      setErr(e instanceof TypeError
        ? 'That site doesn\'t allow other pages to read its images. Download the GIF, then drop the file here.'
        : 'Couldn\'t load it: ' + (e as Error).message);
    } finally { setBusy(''); }
  };

  return (
    <div class="library">
      {src === 'builtin' && <Builtin sample={sample} onSample={onSample} />}

      {src === 'giphy' && (!apiKey ? (
        <div class="giphy-setup">
          <p class="small">Search millions of popular GIFs and memes. GIPHY needs a free API key. It's saved as plain text in this browser's storage and only sent to GIPHY, so use a free key you don't use elsewhere, and click Remove key when you're done on a shared computer.</p>
          <ol class="small muted">
            <li>Open the <a href="https://developers.giphy.com/dashboard/" target="_blank" rel="noopener noreferrer">GIPHY developer dashboard</a> and sign in.</li>
            <li>Choose <b>Create an App</b> → <b>API</b>, then copy the key.</li>
            <li>Paste it below.</li>
          </ol>
          <form class="row" onSubmit={(e) => { e.preventDefault(); if (draftKey.trim()) saveKey(draftKey.trim()); }}>
            <input class="text" type="password" autocomplete="off" placeholder="GIPHY API key" aria-label="GIPHY API key"
              value={draftKey} onInput={(e) => setDraftKey((e.target as HTMLInputElement).value)} />
            <button class="primary" disabled={!draftKey.trim()}>Save key</button>
          </form>
        </div>
      ) : <>
        <form class="row" onSubmit={(e) => { e.preventDefault(); if (q.trim()) search(q.trim(), q.trim()); }}>
          <input class="text" type="search" placeholder="Search GIPHY" aria-label="Search GIPHY" value={q}
            onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
          <button class="primary" disabled={!q.trim() || !!busy}>Search</button>
        </form>
        <div class="chips" role="group" aria-label="Popular topics">
          {TOPICS.map(([l, term]) => (
            <button key={l} class={`chip-btn${topic === l ? ' on' : ''}`} aria-pressed={topic === l} onClick={() => search(term, l)}>{l}</button>
          ))}
        </div>
        <div class="giphy-grid" aria-busy={!!busy}>
          {gifs.map((g) => (
            <button key={g.id} class={`gif${picked === g.id ? ' on' : ''}`} onClick={() => pickGif(g)} title={g.title || 'GIF'}>
              <img src={g.images.fixed_width_small.url} alt={g.title || 'GIF'} loading="lazy" referrerpolicy="no-referrer" />
            </button>
          ))}
        </div>
        <div class="row small muted">
          <a class="giphy-mark" href="https://giphy.com" target="_blank" rel="noopener noreferrer">Powered By GIPHY</a>
          <span class="spacer" />
          <button class="x" onClick={() => { saveKey(''); setGifs([]); }}>Remove key</button>
        </div>
      </>)}

      {src === 'url' && <>
        <p class="muted small">Paste a direct link to a GIF or image. Some sites block other pages from reading their files; if so, download it and drop the file instead.</p>
        <form class="row" onSubmit={(e) => { e.preventDefault(); if (url.trim()) loadUrl(); }}>
          <input class="text" type="url" placeholder="https://…/funny.gif" aria-label="Image link" value={url}
            onInput={(e) => setUrl((e.target as HTMLInputElement).value)} />
          <button class="primary" disabled={!url.trim() || !!busy}>Load</button>
        </form>
      </>}

      {(busy || err) && <p class={`small ${err ? 'error' : 'muted'}`} role="status">{err || busy}</p>}
    </div>
  );
}
