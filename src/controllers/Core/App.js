import { resetToolsVisibility, tools } from '@store/tools';
import {
  activeTool,
  appActions,
  appLoading,
  appStarted,
  appVersion,
  currentEnvironment,
  currentStep,
  environmentConfig,
  filename,
  fileToOpen,
  fullHistoryState,
  historyState,
  nextGroupColorIdx,
  settings,
  stepSinceSave,
  tangramState,
  toolState,
  workspaceData
} from '../../store/appState';
import { resetKitVisibility } from '../../store/kit';
import { initFullHistoryManager } from './Managers/FullHistoryManager';
import { initHistoryManager } from './Managers/HistoryManager';
import { initSaveFileEventListener } from './Managers/SaveFileManager';
import { initSelectManager } from './Managers/SelectManager';
import { Workspace } from './Objects/Workspace';
import { uniqId } from './Tools/utils';

const hasValidCanvasSize = (workspaceData) => {
  const width = workspaceData?.canvasSize?.width;
  const height = workspaceData?.canvasSize?.height;

  return Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0;
};

/**
 * @typedef {object} Settings Configuration de l'application
 * @property {number} magnetismDistance - Distance de magnétisme.
 * @property {number} selectionDistance - Distance de sélection.
 * @property {number} precision - Précision des calculs.
 * @property {number} maxZoomLevel - Niveau de zoom maximal.
 * @property {number} minZoomLevel - Niveau de zoom minimal.
 * @property {number} mainMenuWidth - Largeur du menu principal.
 * @property {string} constraintsDrawColor - Couleur pour dessiner les contraintes.
 * @property {string} temporaryDrawColor - Couleur pour les dessins temporaires.
 * @property {string} referenceDrawColor - Couleur de référence pour le dessin.
 * @property {string} referenceDrawColor2 - Deuxième couleur de référence pour le dessin.
 * @property {number} geometryTransformationAnimationDuration - Durée de l'animation pour la transformation géométrique.
 * @property {boolean} geometryTransformationAnimation - Activer/désactiver l'animation de transformation géométrique.
 * @property {boolean} automaticAdjustment - Ajustement automatique.
 * @property {boolean} areShapesPointed - Indique si les formes sont pointées.
 * @property {number} shapesSize - Taille des formes.
 * @property {number} numberOfDivisionParts - Nombre de parties pour la division.
 * @property {number} numberOfRegularPoints - Nombre de points pour les formes régulières.
 * @property {string} shapesDrawColor - Couleur de dessin pour les formes.
 * @property {number} shapeOpacity - Opacité des formes.
 * @property {number} scalarNumerator - Numérateur pour la mise à l'échelle.
 * @property {number} scalarDenominator - Dénominateur pour la mise à l'échelle.
 * @property {boolean} gridShown - Afficher/masquer la grille.
 * @property {string} gridType - Type de grille ('none', 'square', 'triangle').
 * @property {number} gridSize - Taille de la grille.
 */

/**
 * @typedef {object} HistoryState État de l'historique
 * @property {number} index - Index actuel dans l'historique.
 * @property {Array<object>} steps - Les étapes de l'historique.
 * @property {object | null} startSituation - Situation de départ.
 * @property {Settings} startSettings - Paramètres de départ.
 */

/**
 * @typedef {object} FullHistoryState État complet de l'historique (pour la relecture)
 * @property {number} index - Index actuel.
 * @property {number} actionIndex - Index de l'action en cours.
 * @property {number} numberOfActions - Nombre total d'actions.
 * @property {Array<object>} steps - Les étapes de l'historique complet.
 * @property {boolean} isRunning - Indique si la relecture de l'historique complet est en cours.
 */

/**
 * @typedef {object} TangramState État spécifique au Tangram
 * @property {boolean} isSilhouetteShown - Indique si la silhouette du Tangram est affichée.
 */

/**
 * Classe principale de l'application gérant l'état global, les paramètres, l'historique et les événements.
 * @class App
 */
export class App {
  /**
   * Crée une instance de App.
   * Initialise les dimensions du canvas, l'outil sélectionné, les paramètres par défaut,
   * l'historique, l'historique complet, l'état du tangram et d'autres états internes.
   */
  constructor() {
    /** @type {number | null} Largeur du canvas */
    this.canvasWidth = null;
    /** @type {number | null} Hauteur du canvas */
    this.canvasHeight = null;

    /** @type {object | null} L'outil actuellement sélectionné par l'utilisateur */
    this.tool = null;

    // Les propriétés settings, history, fullHistory, tangram, filename,
    // stepSinceSave, started, appLoading, version, environment,
    // workspaceData, nextGroupColorIdx et fileToOpen sont déléguées aux
    // signaux Lit (voir les getters/setters ci-dessous) : plus aucun champ
    // dupliqué à synchroniser, app.settings === settings.get() en permanence.

    this.workspace = new Workspace();

    /** @type {object} État par défaut de l'application, utilisé pour la réinitialisation */
    this.defaultState = {
      tool: null,
      settings: { ...this.settings },
      history: { ...this.history },
      fullHistory: { ...this.fullHistory },
      tangram: { ...this.tangram },
      stepSinceSave: this.stepSinceSave,
    };

    /**
     * @type {Object.<string, Object.<string, Function>>}
     * Compteur et registre des écouteurs d'événements.
     * La clé externe est le nom de l'événement, la clé interne est un ID unique pour l'écouteur.
     */
    this.listenerCounter = {};

    initSaveFileEventListener(this);
    initSelectManager(this);
  }

  // --- Propriétés déléguées aux signaux Lit (source de vérité unique) ---
  // Les lectures/écritures historiques (app.settings.x, app.history, ...)
  // restent compatibles : le getter renvoie l'objet du signal, dont les
  // mutations directes de propriétés restent visibles comme avant.

  get settings() { return settings.get(); }
  set settings(value) { settings.set(value); }

  get history() { return historyState.get(); }
  set history(value) { historyState.set(value); }

  get fullHistory() { return fullHistoryState.get(); }
  set fullHistory(value) { fullHistoryState.set(value); }

  get tangram() { return tangramState.get(); }
  set tangram(value) { tangramState.set(value); }

  get filename() { return filename.get(); }
  set filename(value) { filename.set(value); }

  get stepSinceSave() { return stepSinceSave.get(); }
  set stepSinceSave(value) { stepSinceSave.set(value); }

  get started() { return appStarted.get(); }
  set started(value) { appStarted.set(value); }

  get appLoading() { return appLoading.get(); }
  set appLoading(value) { appLoading.set(value); }

  get version() { return appVersion.get(); }
  set version(value) { appVersion.set(value); }

  get environment() { return currentEnvironment.get(); }
  set environment(value) { currentEnvironment.set(value); }

  get workspaceData() { return workspaceData.get(); }
  set workspaceData(value) { workspaceData.set(value); }

  get nextGroupColorIdx() { return nextGroupColorIdx.get(); }
  set nextGroupColorIdx(value) { nextGroupColorIdx.set(value); }

  get fileToOpen() { return fileToOpen.get(); }
  set fileToOpen(value) { fileToOpen.set(value); }

  /**
   * Ajoute un écouteur d'événements à la fenêtre et le stocke pour pouvoir le supprimer ultérieurement.
   * @param {string} listenerName - Le nom de l'événement (ex: 'click', 'tool-changed').
   * @param {Function} func - La fonction callback à exécuter lorsque l'événement est déclenché.
   * @returns {string} Un ID unique pour l'écouteur d'événement ajouté, utile pour le supprimer.
   */
  addListener(listenerName, func) {
    const id = uniqId();
    if (!this.listenerCounter[listenerName]) {
      this.listenerCounter[listenerName] = {};
    }
    this.listenerCounter[listenerName][id] = func;
    window.addEventListener(listenerName, func);
    return id;
  }

  /**
   * Supprime un écouteur d'événements de la fenêtre en utilisant son nom et l'ID retourné par addListener.
   * @param {string} listenerName - Le nom de l'événement.
   * @param {string} id - L'ID unique de l'écouteur à supprimer.
   * @returns {void}
   */
  removeListener(listenerName, id) {
    if (
      !id ||
      !this.listenerCounter[listenerName] ||
      !this.listenerCounter[listenerName][id]
    ) {
      // Vérification ajoutée pour la robustesse
      return;
    }
    window.removeEventListener(
      listenerName,
      this.listenerCounter[listenerName][id],
    );
    this.listenerCounter[listenerName][id] = null;
  }

  /**
   * Réinitialise certains paramètres de l'application à leurs valeurs par défaut.
   * Cela inclut la visibilité des outils, la visibilité du kit, et certains paramètres spécifiques
   * tout en conservant l'état actuel de la grille.
   * @returns {void}
   */
  resetSettings() {
    resetToolsVisibility();
    resetKitVisibility();
    // Les réglages imposés par l'environnement (ex: areShapesPointed en Tangram)
    // doivent primer sur les valeurs par défaut de l'application.
    const environmentSettings = environmentConfig.get()?.settings ?? {};
    appActions.updateSettings({
      ...app.defaultState.settings,
      ...environmentSettings,
    });
  }
}

export const app = new App();
if (typeof window !== 'undefined') {
  window.app = app;

  // Pont de compatibilité legacy : app.tool (objet dérivé) est reconstruit
  // à chaque changement d'outil, et les événements émis par appActions sont
  // redispatchés sous leurs noms historiques (tool-changed, settings-changed…).

  const syncTool = () => {
    const toolName = activeTool.get();
    const step = currentStep.get();
    const state = toolState.get();
    const toolInfo = tools.get().find((t) => t.name === toolName);

    const oldToolName = app.tool?.name;
    const previousFamily = app.tool?.selectedFamily || null;
    const previousTemplate = app.tool?.selectedTemplate || null;

    app.tool = {
      ...(app.tool || {}),
      ...state,
      name: toolName,
      currentStep: step,
      selectedFamily:
        toolName === oldToolName
          ? (state.selectedFamily ?? previousFamily ?? null)
          : (state.selectedFamily ?? null),
      // Priorité au template venant du state si fourni, sinon fallback sur le précédent.
      selectedTemplate:
        toolName === oldToolName
          ? (state.selectedTemplate ?? previousTemplate ?? null)
          : (state.selectedTemplate ?? null),
      title: toolInfo?.title,
      type: toolInfo?.type,
    };

    if (toolName !== oldToolName) {
      window.dispatchEvent(new CustomEvent('tool-changed', { detail: app }));
    }
    window.dispatchEvent(new CustomEvent('tool-updated', { detail: app }));
    window.dispatchEvent(new CustomEvent('state-changed', { detail: app }));
  };

  window.addEventListener('tool:activated', syncTool);
  window.addEventListener('tool:state-changed', syncTool);
  window.addEventListener('tool-step-changed', syncTool);
  window.addEventListener('tool-template-changed', syncTool);

  // Les valeurs ne sont plus copiées sur `app` (getters déléguant aux
  // signaux, voir ci-dessus) : ces écouteurs se contentent de redispatcher
  // les événements legacy consommés par les outils/popups, et de capturer
  // la situation de départ de l'historique quand le canvas est prêt.

  window.addEventListener('settings:updated', () => {
    window.dispatchEvent(new CustomEvent('settings-changed', { detail: app }));
    window.dispatchEvent(new CustomEvent('state-changed', { detail: app }));
  });
  window.addEventListener('history:state-changed', () => {
    window.dispatchEvent(new CustomEvent('history-changed', { detail: app }));
    window.dispatchEvent(new CustomEvent('state-changed', { detail: app }));
  });

  window.addEventListener('app:full-history-changed', () => {
    window.dispatchEvent(new CustomEvent('state-changed', { detail: app }));
  });

  window.addEventListener('environment:changed', () => {
    const startSituation = app.workspace?.data;
    if (
      app.environment &&
      app.history.startSituation === null &&
      hasValidCanvasSize(startSituation)
    ) {
      appActions.setHistoryState({
        startSituation,
        startSettings: { ...app.settings },
      });
    }
  });

  window.addEventListener('tangram:state-changed', () => {
    window.dispatchEvent(new CustomEvent('tangram-changed', { detail: app }));
    window.dispatchEvent(new CustomEvent('state-changed', { detail: app }));
  });

  window.addEventListener('app:started-changed', (e) => {
    const started = e.detail?.started ?? appStarted.get();
    if (started) {
      // Capturer startSituation maintenant que le canvas est prêt (canvasWidth/Height valides)
      if (app.environment) {
        const currentSituation = app.history.startSituation;
        const workspaceData = app.workspace?.data;
        if (
          (currentSituation === null || !hasValidCanvasSize(currentSituation)) &&
          hasValidCanvasSize(workspaceData)
        ) {
          appActions.setHistoryState({
            startSituation: workspaceData,
            startSettings: { ...app.settings },
          });
        }
      }
      window.dispatchEvent(new CustomEvent('app-started', { detail: app }));
    }
  });

  window.addEventListener('app:workspace-reset', () => {
    // Après un reset (nouveau workspace vide), recapturer startSituation si le canvas est prêt
    if (app.started && app.environment) {
      const workspaceData = app.workspace?.data;
      if (hasValidCanvasSize(workspaceData)) {
        appActions.setHistoryState({
          startSituation: workspaceData,
          startSettings: { ...app.settings },
        });
      }
    }
  });

  window.addEventListener('workspace:updated', () => {
    window.dispatchEvent(new CustomEvent('state-changed', { detail: app }));
  });

  // État initial : les getters lisent déjà les signaux, seul l'outil
  // dérivé (app.tool) doit être construit une première fois.
  syncTool();

  initHistoryManager();
  initFullHistoryManager();
}
