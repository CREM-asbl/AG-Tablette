import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { appActions, appTool } from '../../src/store/appState';
import { tools } from '../../src/store/tools';

describe('appTool', () => {
  beforeEach(() => {
    tools.set([
      { name: 'move', title: 'Glisser', type: 'move' },
      { name: 'create', title: 'Ajouter une figure', type: 'tool' },
    ]);
    appActions.setActiveTool(null);
  });

  afterEach(() => {
    appActions.setActiveTool(null);
    tools.set([]);
  });

  it('projects activeTool, currentStep and toolState into app.tool shape', () => {
    appActions.setActiveTool('move');
    appActions.setCurrentStep('listen');
    appActions.setToolState({ selectedShapeId: 'shape-1' });

    expect(appTool.get()).toMatchObject({
      name: 'move',
      currentStep: 'listen',
      selectedShapeId: 'shape-1',
      selectedFamily: null,
      selectedTemplate: null,
      title: 'Glisser',
      type: 'move',
    });
  });

  it('preserves selectedFamily/selectedTemplate when reactivating the same tool', () => {
    const template = { name: 'Square' };
    appActions.setActiveTool('create');
    appActions.setToolState({ selectedFamily: 'Quadrilaterals', selectedTemplate: template });
    appActions.setCurrentStep('listen');

    appActions.setActiveTool('create');

    expect(appTool.get()).toMatchObject({
      name: 'create',
      currentStep: null,
      selectedFamily: 'Quadrilaterals',
      selectedTemplate: template,
    });
  });

  it('resets tool state when switching to another tool', () => {
    appActions.setActiveTool('create');
    appActions.setToolState({ selectedFamily: 'Quadrilaterals', selectedTemplate: { name: 'Square' } });

    appActions.setActiveTool('move');

    expect(appTool.get()).toMatchObject({
      name: 'move',
      currentStep: null,
      selectedFamily: null,
      selectedTemplate: null,
    });
    expect(appTool.get().selectedShapeId).toBeUndefined();
  });
});
