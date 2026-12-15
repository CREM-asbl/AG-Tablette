import { TOOL_SIGNAL_EVENTS } from '../../../utils/tool-events';
import { app } from '../App';

const REPLAY_ALLOWED_TOOL_TYPES = new Set([
  'move',
  'transformation',
  'geometryCreator',
  'operation',
  'tool',
]);

/**
 * Cette classe abstraite représente un état possible de l'application
 */
export class Tool {
  constructor(name, title, type) {
    if (this.constructor === Tool) {
      throw new TypeError(
        'Abstract class "Tool" cannot be instantiated directly',
      );
    }
    this.name = name;
    this.title = title;
    this.type = type;
    this.isActive = false;
    this._executingStep = null;

    window.addEventListener('refreshStateUpper', () => {
      if (this.name === app.tool?.name) this.refreshStateUpper();
    });

    this.handler = (event) => this.eventHandler(event);

    // Réaction synchrone aux changements d'outil : les événements
    // signal-era sont émis par appActions après chaque set des signaux
    // d'outil (voir TOOL_SIGNAL_EVENTS). Un watchSignal différé/microtask
    // casserait l'enchaînement synchrone des étapes (garde _executingStep)
    // et le rejeu FullHistory. Les valeurs se lisent via app.tool,
    // projection calculée des signaux.
    this.toolSignalHandler = () => this.handleToolUpdated();
    TOOL_SIGNAL_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, this.toolSignalHandler);
    });
  }

  dispose() {
    TOOL_SIGNAL_EVENTS.forEach((eventName) => {
      window.removeEventListener(eventName, this.toolSignalHandler);
    });
  }

  /**
   * Appelée par la fonction de dessin, lorsqu'il faut dessiner l'action en cours
   */
  refreshStateUpper() {}

  /**
   * Exécuter les actions liée à l'état.
   */
  executeAction() {
    this._executeAction();
    window.dispatchEvent(new CustomEvent('refresh'));
    window.dispatchEvent(
      new CustomEvent('actions-executed', { detail: { name: this.title } }),
    );
  }

  /**
   * (appelé quand l'utilisateur sélectionne le state)
   */
  start() {
    console.error('start() not implemented');
  }

  /**
   * (appelé si changement de state)
   */
  end() {
    console.error('end() not implemented');
  }

  /**
   * Gere l'animation de déplacement
   * override pour changer d'animation
   */
  animate() {
    window.dispatchEvent(new CustomEvent('refreshUpper'));
    this.requestAnimFrameId = window.requestAnimationFrame(() =>
      this.animate(),
    );
  }

  stopAnimation() {
    window.cancelAnimationFrame(this.requestAnimFrameId);
  }

  removeListeners() {
    app.removeListener('canvasMouseMove', this.mouseMoveId);
    app.removeListener('canvasMouseDown', this.mouseDownId);
    app.removeListener('canvasMouseUp', this.mouseUpId);
    app.removeListener('canvasClick', this.mouseClickId);
    app.removeListener('objectSelected', this.objectSelectedId);
    app.removeListener('canvasTouchMove', this.touchMoveId);
    app.removeListener('canvasTouchEnd', this.touchEndId);
    app.removeListener('canvasLongPress', this.longPressId);
  }

  /**
   * Réagit à un changement d'outil/étape/état d'outil (signaux lus via
   * app.tool) : exécute l'étape courante si cet outil est actif, termine
   * l'outil s'il vient d'être désactivé.
   */
  handleToolUpdated() {
    const tool = app.tool;
    if (!tool) {
      this.isActive = false;
      this.end();
      return;
    }

    if (tool.name === this.name) {
      this.isActive = true;
      const step = tool.currentStep;

      if (!step) return;

      // Garde-fou contre la récursion synchrone de la même étape
      if (this._executingStep === step) return;

      if (
        app.fullHistory?.isRunning &&
        !REPLAY_ALLOWED_TOOL_TYPES.has(this.type)
      ) {
        return;
      }

      if (typeof this[step] === 'function') {
        try {
          this._executingStep = step;
          this[step]();
        } finally {
          this._executingStep = null;
        }
      }
    } else if (this.isActive) {
      this.isActive = false;
      this.end();
    }
  }

  eventHandler(event) {
    if (event.type === 'objectSelected') {
      this.objectSelected(event.detail.object);
    } else if (
      ['canvasTouchStart', 'canvasTouchMove', 'canvasTouchEnd'].includes(
        event.type,
      )
    ) {
      this[event.type](event.detail.touches);
    } else if (event.type === 'canvasMouseWheel') {
      this[event.type](event.detail.deltaY);
    } else {
      this[event.type]();
    }
  }
}
