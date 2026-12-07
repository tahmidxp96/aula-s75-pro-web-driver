import { render } from 'preact';
import { App } from './ui/App';
import { startFx } from './ui/fx';
import { watchSystemTheme } from './ui/theme';
import { startInstall } from './ui/install';
import './ui/styles.css';
import './headless';

render(<App />, document.getElementById('app')!);
startFx();
watchSystemTheme();
startInstall();
