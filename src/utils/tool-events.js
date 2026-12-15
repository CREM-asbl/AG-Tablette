/**
 * Événements émis par `appActions` après chaque mise à jour des signaux
 * d'outil (`activeTool`, `toolState`, `currentStep`).
 *
 * Les consommateurs non-Lit de l'état d'outil (base `Tool`, canvas-layer,
 * shape-selector, enregistreur FullHistoryManager) écoutent ces événements
 * de façon synchrone plutôt que les anciens `tool-changed`/`tool-updated`
 * dispatchés par App.js : l'exécution des étapes d'outil et l'ordre
 * chronologique d'enregistrement doivent rester synchrones avec les
 * appels à `appActions` (voir aussi le cas `settings:updated` de
 * FullHistoryManager). Les valeurs, elles, se lisent sur les signaux
 * (projection `appTool` / `app.tool`).
 */
export const TOOL_SIGNAL_EVENTS = [
  'tool:activated',
  'tool:state-changed',
  'tool-step-changed',
  'tool-template-changed',
];
