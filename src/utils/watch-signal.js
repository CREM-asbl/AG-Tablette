import { Signal } from '@lit-labs/signals';

/**
 * Observe les changements d'un signal hors composant Lit (les composants
 * utilisent `SignalWatcher`, pas besoin de ce helper).
 *
 * Le callback n'est pas invoqué pour la valeur initiale, seulement lors
 * des changements ultérieurs. Les changements synchrones multiples sont
 * coalescés en un seul appel (microtask) avec la dernière valeur :
 * le polyfill interdit de lire un Computed pendant la notification du
 * Watcher, d'où ce flush différé.
 *
 * @param {{ get: () => any }} source Signal (State ou Computed) à observer
 * @param {(value: any, previousValue: any) => void} callback
 * @returns {() => void} Fonction de désabonnement
 */
export function watchSignal(source, callback) {
  const computed = new Signal.Computed(() => source.get());
  let lastValue = computed.get();
  let disposed = false;
  let scheduled = false;

  const watcher = new Signal.subtle.Watcher(() => {
    if (disposed || scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      if (disposed) return;
      const nextValue = computed.get();
      if (!Object.is(nextValue, lastValue)) {
        const previousValue = lastValue;
        lastValue = nextValue;
        callback(nextValue, previousValue);
      }
    });
  });
  watcher.watch(computed);

  return () => {
    disposed = true;
    watcher.unwatch(computed);
  };
}
