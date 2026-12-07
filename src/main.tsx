import { render } from 'preact';
import { App } from './ui/App';
import { startFx } from './ui/fx';
import { watchSystemTheme } from './ui/theme';
import { startInstall } from './ui/install';
import './ui/styles.css';

render(<App />, document.getElementById('app')!);
startFx();
watchSystemTheme();
startInstall();

// Console API (window.kbwd) pulls in the GIF pipeline; load it once the page is idle.
const idle = (globalThis as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500));
idle(() => { void import('./headless'); });
