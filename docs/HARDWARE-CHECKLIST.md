# Hardware checklist

These features were built from the reverse-engineered vendor driver and are marked **experimental** in the app until someone confirms them on a real AULA S75 Pro. Tick an item by opening an issue with what you saw.

Everything confirmed so far was tested on **macOS**. Results from Windows and Linux are especially welcome, even for items already marked working; say which system and browser you used.

Before you start: note your current lighting, keymap and macros. **Fn + Esc** restores the default lighting if something looks wrong.

| Feature | Connection | How to check | Status |
|---|---|---|---|
| Lighting | USB | Apply a few effects and colours on **Lighting**. | working, not marked experimental |
| Lighting | 2.4 GHz | Same, over the receiver. | working, not marked experimental |
| Side and bottom lights: On / Off | USB | **Lighting → Light bar and side lights**, click Off then On. | confirmed (December 2026) |
| Keymap | USB | Remap a key on **Keymap**, type it, then reset the layer. | working, not marked experimental |
| Keymap | 2.4 GHz | Same, over the receiver. | to check |
| Macros | USB | Record a short macro, bind it to a key, press the key. Try each play mode (once, repeat, toggle, while held). | to check |
| Settings | USB and 2.4 GHz | Toggle each item on **Settings** (Windows-key lock, Alt+F4, Alt+Tab, Fn switch, sleep time, debounce) and check the keyboard follows. | to check |
| Clock | USB and 2.4 GHz | On **Settings**, click **Sync Clock Now**; check the time on the keyboard's screen. | to check |
| 12-hour clock (byte 9 of the clock packet = 1) | USB | Tried as a 12-hour format flag. | no effect: the screen stays 24-hour (December 2026) |
| Screen upload | USB | Upload a short GIF on **Screen**, then **Factory restore**. | to check |
| Per-key colours | USB | **Lighting → Per-key colours**: paint a few keys, click Apply to keyboard. Unplug and replug: do the colours stay? | to check |
| Per-key colours | 2.4 GHz | Same, over the receiver. | to check |
| Music and screen lighting (04 20) | USB | **Lighting → Music and screen lighting**: try Microphone, Tab or system sound, and Screen colours. Do the keys follow? If it fails, copy the `04 20` lines from the traffic log under Advanced: byte 3 of the reply says whether the keyboard took the frame. | confirmed for all three sources (December 2026) |
| Screen editor | USB | **Screen → Draw your own**: draw two frames, add text, upload. | to check |
| Per-key colour read (04 f5) | USB | **Lighting → Per-key colours → Load from keyboard**. With per-key colours applied at full brightness, the editor should show the same colours. AulaToolkit reads this on a real S75 Pro. | to check with this app |
| Mouse actions on keys | USB and 2.4 GHz | **Keymap**: give a key each **Mouse** action (left, right, middle, double click, scroll up and down, back, forward), write the layer and try it. open-aula's notes and code disagree on these bytes (`01 01 00 00` against `01 01 01 00` for a left click); the app sends the code's version. | to check |
| Mouse clicks in macros | USB | **Macros → + Click** for each button, write, bind and press the key. | to check |
| Macros over 2.4 GHz (cmd 09) | 2.4 GHz | Write a short macro over the receiver, bind it, press the key. AulaToolkit reports this working. | to check with this app |
| Lights off when locked | USB and 2.4 GHz | **Settings → Lights while locked**, then lock the computer and unlock it. | to check |
| Reset keyboard | USB | **Settings → Reset keyboard**. Remapped keys, macros, settings and lighting should be back to defaults. | to check |
| Interrupted write | USB | Pull the cable during a screen upload. The page should say the update stopped partway. Then plug back in: does the keyboard work, and does a second upload succeed? | to check |

## Known not to work

- **Side and bottom lights: colour, brightness, speed.** The keyboard ignores them from a computer; use the Fn shortcuts.
- **Top light bar.** No command is known; **Fn + Z** is the only way to change it.
- **Bluetooth.** Browsers can't configure keyboards over Bluetooth.
