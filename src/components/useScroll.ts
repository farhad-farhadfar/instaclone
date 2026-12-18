import { useCallback, useLayoutEffect, useRef, type UIEvent } from 'react';

const positions = new Map<string, number>();

/** Keeps a screen's scroll offset when it is unmounted and restored on the way back. */
export function useScrollRestore<T extends HTMLElement>(key: string) {
  const ref = useRef<T | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const saved = positions.get(key) ?? 0;
    el.scrollTop = saved;
  }, [key]);

  const onScroll = useCallback(
    (e: UIEvent<T>) => {
      positions.set(key, e.currentTarget.scrollTop);
    },
    [key],
  );

  return { ref, onScroll };
}
