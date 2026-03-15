export function isOverlayMode() {
  if (typeof window === 'undefined') return false;
  return window.location.hash === '#overlay';
}
