/** Tracks whether the last interaction came from a pointer or a keyboard (for focus rings). */
let installed = false;

export function installModalityTracker(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const root = document.documentElement;
  root.dataset.modality = 'pointer';
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      root.dataset.modality = 'keyboard';
    },
    true,
  );
  window.addEventListener(
    'pointerdown',
    () => {
      root.dataset.modality = 'pointer';
    },
    true,
  );
}
