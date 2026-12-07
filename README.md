# Keyboard Web Driver

**Open it in your browser: [tahmidxp96.github.io/kb-webdriver](https://tahmidxp96.github.io/kb-webdriver/)** (desktop Chrome, Edge or Opera). Nothing to install.

Unofficial, browser-based configurator for keyboards, built on WebHID. First target: **AULA S75 Pro** (USB cable and 2.4 GHz receiver). Not affiliated with AULA.

Works in desktop Chrome, Edge and Opera on **macOS, Windows and Linux**. Firefox and Safari don't support WebHID. Everything runs in the browser. The only network use is opt-in: GIPHY search (with your own free API key) and loading an image from a link you paste.

| OS | Setup |
|---|---|
| macOS | None |
| Windows | None. Quit AULA's own app if the keyboard won't open. |
| Linux | One-time udev rule: download it from **Settings → Operating system** (or Advanced → Setup), copy to `/etc/udev/rules.d/`, run `sudo udevadm control --reload-rules && sudo udevadm trigger`, replug. Avoid Snap/Flatpak browsers. |

## Status
- [x] M0 – scaffold, tests, GitHub Pages deploy
- [x] M1 – USB and 2.4 GHz transports, mock device, raw HID console, device inspector, clock/battery smoke tests
- [x] M2 – generic diagnostics (key tester, chatter, rollover, polling rate)
- [x] M3 – lighting · [x] M4 – keymap (2.4 GHz experimental) · [x] M5 – macros (USB only) & settings, experimental · [x] M6 – screen image/GIF (USB, experimental) · [x] M7 – 2.4 GHz polish (battery, wake retry, auto-connect)

## From the manual
- **Guide tab:** an interactive map of every Fn shortcut and the F-row media keys for the keyboard's Windows, macOS, iOS and Android modes, plus pairing steps for Bluetooth, 2.4 GHz and USB. Works without a keyboard.
- **Clock:** set automatically on connect, because turning the power switch off resets it. You can turn this off in Settings.
- **Battery:** the header shows the percentage and an estimated time left, based on the manual's 30 h (lit) to 80 h (dark).
- **OS mode:** the keyboard's own System Switch (knob menu) is recommended. The app's Mac remap asks first, to avoid swapping the keys twice.
- **Diagnostics:** compares the measured polling rate with the spec (1000 Hz wired or 2.4 GHz, 125 Hz Bluetooth).

## Screen GIF tools
Drop any image or GIF on the **Screen** tab. In your browser (Web Worker), it is:
auto-trimmed (solid borders), resized and cropped to 135×240 (fill / fit / stretch, zoom, crop position, rotation),
dithered for the 16-bit panel, and compressed to the keyboard's limits: near-duplicate frames merged, long GIFs
resampled to ≤141 frames with the same duration, frames > 510 ms repeated or shortened. Download the result as a
keyboard-ready GIF, or upload it over USB.

**GIF library:** three sources.
- **Keyboard Puns:** 20 original animations (`src/media/samples.ts`), such as *Shift Happens*, *Space Bar* and *Where's the Any Key?*, drawn in the browser at 135×240. Nothing is downloaded and there's nothing to license.
- **GIPHY:** search trending and classic GIFs and memes. Each visitor pastes their own free key from the [GIPHY dashboard](https://developers.giphy.com/dashboard/). It's stored only in their browser, and requests go straight to GIPHY, as GIPHY's terms require. GIFs aren't cached or bundled.
- **From Link:** any https image whose site allows cross-origin reads.

**Clear Image & Options** resets the editor only.

**Factory animation:** AULA's original screen GIF is `app/gif/S75Pro/0.gif` inside their Windows driver (an Inno Setup
installer): 135×240, 139 frames, 40 ms each. To get it without running the installer:
`innoextract -I app/gif AULA_S75_Pro_Driver.exe`. Put it at `public/factory/aula-s75pro-0.gif` and **Load Factory Animation**
on the Screen tab loads it frame for frame, ready to upload. The live site includes it, so restoring the original animation
needs no download. If a copy of the app doesn't have the file, it asks for `0.gif` once and keeps it in the browser (IndexedDB).
The animation is AULA's work, included only so owners can restore their keyboard; AULA can ask for it to be removed.

### Headless API
The same pipeline has no UI dependency. In the app, it's on `window.kbwd`:
```js
const { frames, stats } = await kbwd.prepare(file, { fit: 'cover', maxFrames: 60, dither: true });
kbwd.download(kbwd.encodeGif(frames), 'screen.gif');   // keyboard-ready GIF
await kbwd.upload(frames);                              // needs a USB-connected keyboard in this tab
const sample = kbwd.sampleFile(kbwd.samples[0]);       // any built-in sample as a GIF File
```
Or build it as a standalone ES module for your own page: `npm run build:lib` → `dist-lib/kbwd-media.js`
(exports `prepare`, `prepareInWorker`, `encodeGif`, `screenImage`, `DEFAULT_OPTIONS`). Requires a Chromium browser
(ImageDecoder, OffscreenCanvas); it works in headless Chrome too.

## Develop
```bash
npm install
npm run dev     # http://localhost:5173
npm test
npm run build   # static output in dist/
```

## Deploy (GitHub Pages)
Push to `main`, then in the repo: **Settings → Pages → Source: GitHub Actions**. The workflow in `.github/workflows/deploy.yml` tests, builds and publishes `dist/`.

## Layout
```
src/transport/   USB (64-byte feature reports), dongle (32-byte frames + checksum), mock; serialized queue + allowlist
src/protocol/    pure encoders per model (s75pro/)
src/devices/     model registry (VID/PID, HID collection, transport)
src/core/        WebHID connect / restore / inspect
src/media/       image/GIF pipeline (decode, trim, fit, dedupe, resample, dither, GIF encode), Web Worker
src/diag/        keyboard diagnostics engine (works with any keyboard)
src/devices/layouts/  layout data (ANSI 75%)
src/ui/          Preact components
```

## Safety
Every packet passes an allowlist of documented opcodes; unknown commands (including anything firmware-related) are refused unless you explicitly enable raw mode. Use at your own risk.

## Credits
Protocol knowledge from community reverse engineering: [open-aula](https://github.com/paulcoding810/open-aula) and [aula-s75-macos](https://github.com/euriconicacio/aula-s75-macos). This project is an independent implementation written from their protocol notes; no code is copied.
