# Hardware checklist

These features were built from the reverse-engineered vendor driver and are marked **experimental** in the app until someone confirms them on a real AULA S75 Pro. Tick an item by opening an issue with what you saw.

Before you start: note your current lighting, keymap and macros. **Fn + Esc** restores the default lighting if something looks wrong.

| Feature | Connection | How to check | Status |
|---|---|---|---|
| Lighting | USB | Apply a few effects and colours on **Lighting**. | working, not marked experimental |
| Lighting | 2.4 GHz | Same, over the receiver. | working, not marked experimental |
| Side and bottom lights: On / Off | USB | **Lighting → Side and bottom lights**, click Off then On. | confirmed (December 2026) |
| Keymap | USB | Remap a key on **Keymap**, type it, then reset the layer. | working, not marked experimental |
| Keymap | 2.4 GHz | Same, over the receiver. | to check |
| Macros | USB | Record a short macro, bind it to a key, press the key. Try each play mode (once, repeat, toggle, while held). | to check |
| Settings | USB and 2.4 GHz | Toggle each item on **Settings** (Windows-key lock, Alt+F4, Alt+Tab, Fn switch, sleep time, debounce) and check the keyboard follows. | to check |
| Clock | USB and 2.4 GHz | On **Settings**, click **Sync Clock Now**; check the time on the keyboard's screen. | to check |
| Screen upload | USB | Upload a short GIF on **Screen**, then **Factory restore**. | to check |
| Per-key colour read (04 f5) | USB | Not used by the page yet; needs a capture first. | to check |
| Interrupted write | USB | Pull the cable during a screen upload. The page should say the update stopped partway. Then plug back in: does the keyboard work, and does a second upload succeed? | to check |

## Known not to work

- **Side and bottom lights: colour, brightness, speed.** The keyboard ignores them from a computer; use the Fn shortcuts.
- **Top light bar.** No command is known; **Fn + Z** is the only way to change it.
- **Bluetooth.** Browsers can't configure keyboards over Bluetooth.
