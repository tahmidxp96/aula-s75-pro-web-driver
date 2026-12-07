// Injected at build time (vite.config.ts).
/** "0.1.<run>" on deploys, "<package version>-dev" locally. */
declare const __APP_VERSION__: string;
/** Short commit hash of the deploy; empty locally. */
declare const __APP_COMMIT__: string;
/** ISO time of the build. */
declare const __APP_BUILT__: string;
