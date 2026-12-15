import { signal } from '@lit-labs/signals';
import { describe, expect, it, vi } from 'vitest';
import { watchSignal } from '../../src/utils/watch-signal.js';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('watchSignal', () => {
  it('ne déclenche pas le callback pour la valeur initiale', async () => {
    const source = signal(1);
    const callback = vi.fn();

    watchSignal(source, callback);
    await flush();

    expect(callback).not.toHaveBeenCalled();
  });

  it('déclenche le callback avec la nouvelle valeur après un changement', async () => {
    const source = signal(1);
    const callback = vi.fn();
    watchSignal(source, callback);

    source.set(2);
    await flush();

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(2, 1);
  });

  it('coalesce les changements synchrones multiples en un seul appel', async () => {
    const source = signal(0);
    const callback = vi.fn();
    watchSignal(source, callback);

    source.set(1);
    source.set(2);
    source.set(3);
    await flush();

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(3, 0);
  });

  it('ne déclenche pas si la valeur est inchangée (Object.is)', async () => {
    const value = { id: 1 };
    const source = signal(value);
    const callback = vi.fn();
    watchSignal(source, callback);

    source.set(value);
    await flush();

    expect(callback).not.toHaveBeenCalled();
  });

  it('arrête les notifications après désabonnement', async () => {
    const source = signal(0);
    const callback = vi.fn();
    const dispose = watchSignal(source, callback);

    dispose();
    source.set(1);
    await flush();

    expect(callback).not.toHaveBeenCalled();
  });

  it('arrête les notifications si le désabonnement précède le flush', async () => {
    const source = signal(0);
    const callback = vi.fn();
    const dispose = watchSignal(source, callback);

    source.set(1);
    dispose();
    await flush();

    expect(callback).not.toHaveBeenCalled();
  });
});
