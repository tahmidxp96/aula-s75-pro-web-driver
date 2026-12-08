// Small stroke icons in one visual language (1.6 px, round caps), sized to sit beside 14 px text.
const P: Record<string, string> = {
  lighting: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  keymap: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 9h.01M11 9h.01M15 9h.01M7 13h.01M17 9h.01M8 15.5h8M11 13h.01M15 13h.01',
  macros: 'M5 4l14 8-14 8z',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  screen: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 15l2-2 2 2 2-3',
  guide: 'M5 4h9a5 5 0 0 1 5 5v11H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  diagnostics: 'M3 12h4l2-6 4 12 2-6h6',
  advanced: 'M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12',
  sun: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  contrast: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18M12 7h5.5M12 11h8.5M12 15h8M12 19h4',
  // GitHub mark outline, drawn for this project. The mark itself is a GitHub trademark.
  github: 'M9.6 21.2v-4.1C6.4 16.4 4.2 14 4.2 10.8c0-1.6.6-3 1.5-4.1L5.4 2.8l3.7 1.6a8.7 8.7 0 0 1 5.8 0l3.7-1.6-.3 3.9c.9 1.1 1.5 2.5 1.5 4.1 0 3.2-2.2 5.6-5.4 6.3v4.1M9.6 19.2c-2.9.6-4-.6-5.4-2.6',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14',
  keyboard: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 10h.01M10 10h.01M13 10h.01M16 10h.01M8 14h8',
};
export const Icon = ({ name, size = 18 }: { name: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
);
