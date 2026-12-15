import { app } from '../../../src/controllers/Core/App';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// S'assurer que le module n'est pas mocké par d'autres tests
vi.unmock('../../../src/controllers/Core/App');

const { mockAppActions, mockEnvironmentConfig } = vi.hoisted(() => ({
  mockAppActions: {
    setActiveTool: vi.fn(),
    setCurrentStep: vi.fn(),
    setToolState: vi.fn(),
    setSelectedTemplate: vi.fn(),
    updateSettings: vi.fn(),
    setHistoryState: vi.fn(),
    setFullHistoryState: vi.fn(),
    setTangramState: vi.fn(),
    setFilename: vi.fn(),
    setLoading: vi.fn(),
    setStarted: vi.fn(),
    setStepSinceSave: vi.fn(),
  },
  mockEnvironmentConfig: {
    get: vi.fn(() => null),
  }
}));

// Mock minimal pour les dépendances
vi.mock('../../../src/store/appState', () => ({
  activeTool: { get: vi.fn(() => null) },
  appTool: { get: vi.fn(() => ({ name: 'move', currentStep: 'listen', selectedTemplate: null })) },
  currentStep: { get: vi.fn(() => null) },
  selectedTemplate: { get: vi.fn(() => null) },
  toolState: { get: vi.fn(() => ({})) },
  createWatcher: vi.fn(() => vi.fn()),
  settings: { get: vi.fn(() => ({ magnetismDistance: 20 })), set: vi.fn() },
  tangramState: { get: vi.fn(() => ({})), set: vi.fn() },
  historyState: { get: vi.fn(() => ({ index: -1 })), set: vi.fn() },
  fullHistoryState: { get: vi.fn(() => ({ steps: [] })), set: vi.fn() },
  stepSinceSave: { get: vi.fn(() => false), set: vi.fn() },
  filename: { get: vi.fn(() => ''), set: vi.fn() },
  workspaceData: { get: vi.fn(() => ({})), set: vi.fn() },
  nextGroupColorIdx: { get: vi.fn(() => 0), set: vi.fn() },
  appLoading: { get: vi.fn(() => false), set: vi.fn() },
  appStarted: { get: vi.fn(() => false), set: vi.fn() },
  appVersion: { get: vi.fn(() => '1.0.0'), set: vi.fn() },
  currentEnvironment: { get: vi.fn(() => null), set: vi.fn() },
  fileToOpen: { get: vi.fn(() => null), set: vi.fn() },
  environmentConfig: mockEnvironmentConfig,
  appActions: mockAppActions,
}));

vi.mock('../../../src/store/tools', () => ({
  tools: {
    get: vi.fn(() => [{ name: 'move', title: 'Déplacer', type: 'move' }]),
  },
  resetToolsVisibility: vi.fn(),
}));

vi.mock('../../../src/store/kit', () => ({
  resetKitVisibility: vi.fn(),
}));

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnvironmentConfig.get.mockReturnValue(null);
  });

  it('initializes with default values', () => {
    expect(app.settings.magnetismDistance).toBe(20);
    expect(app.started).toBe(false);
    expect(app.history.index).toBe(-1);
  });

  it('delegates app.tool to the appTool computed signal', () => {
    expect(app.tool).toEqual({
      name: 'move',
      currentStep: 'listen',
      selectedTemplate: null,
    });
  });

  it('does not dispatch legacy tool-changed/tool-updated events', () => {
    const legacyHandler = vi.fn();
    window.addEventListener('tool-changed', legacyHandler);
    window.addEventListener('tool-updated', legacyHandler);

    window.dispatchEvent(new CustomEvent('tool:activated'));

    expect(legacyHandler).not.toHaveBeenCalled();
    window.removeEventListener('tool-changed', legacyHandler);
    window.removeEventListener('tool-updated', legacyHandler);
  });

  it('resetSettings calls reset functions and updates settings action', async () => {
    const { resetToolsVisibility } = await import('../../../src/store/tools');
    const { resetKitVisibility } = await import('../../../src/store/kit');

    app.resetSettings();

    expect(resetToolsVisibility).toHaveBeenCalled();
    expect(resetKitVisibility).toHaveBeenCalled();
    expect(mockAppActions.updateSettings).toHaveBeenCalledWith(app.defaultState.settings);
  });

  it('resetSettings keeps the environment settings on top of the defaults', async () => {
    mockEnvironmentConfig.get.mockReturnValue({
      name: 'Tangram',
      settings: { areShapesPointed: false },
    });

    app.resetSettings();

    expect(mockAppActions.updateSettings).toHaveBeenCalledWith({
      ...app.defaultState.settings,
      areShapesPointed: false,
    });
  });
});
