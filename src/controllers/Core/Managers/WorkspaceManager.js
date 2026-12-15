import { appStarted } from '../../../store/appState';
import { watchSignal } from '../../../utils/watch-signal.js';
import { app } from '../App';
import { Workspace } from '../Objects/Workspace';

export const setWorkspace = (workspace) => {
  if (!workspace || !workspace.id) {
    console.error('Workspace object is not valid');
    return;
  }
  app.workspace = workspace;
  window.dispatchEvent(new CustomEvent('reset-selection-constraints'));
};

export const setWorkspaceFromObject = async (data, center = true) => {
  const ws = new Workspace();
  setWorkspace(ws);
  await ws.initFromObject(data, center);
};

// Au démarrage (signal appStarted), hors fichier venu du serveur,
// réinitialiser les contraintes de sélection.
watchSignal(appStarted, (started) => {
  if (started && !app.fileFromServer) {
    window.dispatchEvent(new CustomEvent('reset-selection-constraints'));
  }
});
