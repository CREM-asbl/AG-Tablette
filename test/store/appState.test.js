import { appActions, resetWorkspaceState, tangramState } from '../../src/store/appState.js';

describe('Tangram state', () => {
  afterEach(() => {
    resetWorkspaceState();
  });

  it('keeps the default color available through Tangram state and workspace resets', () => {
    expect(tangramState.get().defaultColor).toBe('#006CAA');

    appActions.setTangramState({ mode: 'reproduction' });
    expect(tangramState.get().defaultColor).toBe('#006CAA');

    resetWorkspaceState();
    expect(tangramState.get().defaultColor).toBe('#006CAA');
  });
});
