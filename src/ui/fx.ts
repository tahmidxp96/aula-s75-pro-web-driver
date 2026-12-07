/** Marks the page as scrolled so the header can draw its bottom rule only when content is beneath it. */
export function startFx() {
  let st = false;
  const onScroll = () => { const v = scrollY > 8; if (v !== st) { st = v; document.documentElement.toggleAttribute('data-scrolled', v); } };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
