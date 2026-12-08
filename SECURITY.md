# Security

This app sends commands to a keyboard over WebHID. A wrong command could change settings unexpectedly or, in the worst case, leave the keyboard unusable, so problems in what the app sends count as security issues.

## Report a problem

Please report privately through GitHub's **Report a vulnerability** button on the repository's **Security** tab, rather than in a public issue. Include:

- what you did, and what the keyboard did;
- the packets from **Advanced → Log**, if you have them;
- your connection (USB or 2.4 GHz), browser and operating system.

Examples worth reporting:

- the app sends a command that isn't on the allowlist, or a firmware or bootloader command;
- an allowed command does something other than what the page says;
- a way for a web page or pasted link to make the app send commands without the user clicking;
- the app sending data anywhere other than GIPHY (when you search it) or a link you pasted.

## What's in place

- Every packet passes an allowlist of known commands ([`safety.ts`](src/protocol/s75pro/safety.ts)). Firmware commands are never on it. The console's raw mode skips the allowlist only after the user types "raw".
- The site is static files on GitHub Pages with a strict content security policy and no third-party scripts, trackers or analytics. The support panel is SupportKori's page in a cross-origin iframe, preloaded in the background once the app is idle (skipped when saving data, on 2G or offline); it can't reach the page or WebHID.
- The GIPHY API key, if you add one, is stored as plain text in your browser's local storage and sent only to GIPHY.
