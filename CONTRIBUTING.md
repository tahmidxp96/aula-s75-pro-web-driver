# Contributing

Thanks for helping. Bug reports, hardware test results and pull requests are all welcome.

## Run it locally

```bash
npm install
npm run dev     # http://localhost:5173
npm run lint    # oxlint
npm test        # Vitest unit tests
npm run build   # type-check and build into dist/
```

Use desktop Chrome, Edge or Opera; other browsers don't have WebHID.

## Work without a keyboard

On the connect screen, click **Try a demo** (USB), or use **Advanced → Demo keyboards** for the 2.4 GHz one. The demo keyboard (`MockTransport`) answers every command the way the real one does, so you can use every page, watch the packets in **Advanced → Developer tools → Log**, and try failure cases. In tests, `MockTransport` has a `failOn` option that makes the Nth request fail, which simulates a pulled cable.

## Before you open a pull request

- `npm run lint`, `npm test` and `npm run build` must pass. The **Check** workflow runs all three on every pull request.
- Keep the safety allowlist in [`src/protocol/s75pro/safety.ts`](src/protocol/s75pro/safety.ts) small. A new command needs a source (a capture, or a reference in the vendor driver) in the pull request, and a test that its packets pass the allowlist.
- Never add firmware or bootloader commands.
- Write interface text in plain, sentence-case English.

## Hardware results

The most useful contribution is testing on a real keyboard. [docs/HARDWARE-CHECKLIST.md](docs/HARDWARE-CHECKLIST.md) lists what still needs confirming and how to check each item. Open an issue with your results, your connection (USB or 2.4 GHz) and the firmware version if you know it.

## Captures

If a command behaves differently on your keyboard, a capture helps most: the packets from **Advanced → Log**, or a USBPcap or Wireshark capture of AULA's own Windows app doing the same thing.

## License of contributions

By sending a pull request, you agree that your contribution is offered under the same terms as the rest of the project: your choice of [MIT](LICENSE-MIT) or [0BSD](LICENSE-0BSD). See [LICENSING.md](LICENSING.md).
