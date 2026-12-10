import { render } from 'preact';
import { App, preloadPages } from './ui/App';
import { startFx } from './ui/fx';
import { isInstalled, startInstall } from './ui/install';
import { keepData, startLaunchHandling } from './core/pwa';
import './ui/styles.css';

// index.html carries plain text for search engines and browsers without scripts; the app takes its place.
const root = document.getElementById('app')!;
root.replaceChildren();
render(<App />, root);
startFx();
startInstall();
startLaunchHandling();
// The installed app holds macros, colours and drawings: ask the browser to keep them.
if (isInstalled()) void keepData();

// Console API (window.kbwd) pulls in the GIF pipeline, and the pages other than the one
// on screen load on their own; fetch both once the page is idle.
const idle = (globalThis as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500));
idle(() => { void import('./headless'); void preloadPages(); });
