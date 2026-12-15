import { tools } from '@store/tools';
import { appActions } from '../../store/appState.js';
import { loadKit, resetKit } from '../../store/kit';
import { app } from './App';

// Émission d'événements natifs (remplace l'ancien eventUtils de src/core/)
const emitEvent = (type, detail) => {
  window.dispatchEvent(
    new CustomEvent(type, { detail, bubbles: true, cancelable: true }),
  );
};

const isValidColor = (value) => {
  if (typeof value !== 'string') return false;
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) return true;
  if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\)$/.test(value)) return true;
  try {
    return typeof CSS !== 'undefined' && CSS.supports('color', value);
  } catch {
    return false;
  }
};

const extractToolMetadata = (module) => {
  const tool = module?.default?.tool;
  if (!tool) return null;
  if (import.meta.env.DEV) {
    console.log(`[extractToolMetadata] Tool instance created/accessed: ${tool.name}`);
  }
  return {
    name: tool.name,
    title: tool.title,
    type: tool.type,
    description: tool.description,
    isVisible: true,
  };
};

export const loadEnvironnement = async (name) => {
  try {
    if (typeof name !== 'string' || !name) {
      throw new Error(
        "Nom d'environnement invalide: une chaîne non vide est requise",
      );
    }

    // Utiliser les signaux Lit pour gérer l'état
    appActions.setLoading(true);

    // Émettre événement de début de chargement
    emitEvent('environment:loading', { name });

    const config = await import(`./Environments/${name}.js`);

    if (!config.default) {
      throw new Error(
        `Configuration d'environnement non trouvée pour "${name}"`,
      );
    }

    if (
      typeof config.default.name !== 'string' ||
      !config.default.name ||
      !Array.isArray(config.default.modules)
    ) {
      throw new Error(
        'Configuration invalide: name (chaîne requise) et modules (tableau requis) sont attendus',
      );
    }

    if (config.default.settings) {
      // Synchroniser avec les signaux Lit
      appActions.updateSettings(config.default.settings);
    }

    // Chargement conditionnel du kit avec gestion d'erreur
    try {
      config.default.kit ? await loadKit(name) : resetKit();
    } catch (kitError) {
      console.warn(`Erreur lors du chargement du kit pour ${name}:`, kitError);
      emitEvent('environment:kit-error', { name, error: kitError });
      resetKit();
    }

    await loadModules(config.default.modules);

    const environment = new Environment(config.default);

    // Synchroniser l'environnement immédiatement pour que app.workspace.data y ait accès
    appActions.setEnvironment(environment);

    await app.workspace.resetWorkspace();

    // Capturer startSituation seulement si le canvas est déjà prêt (changement d'environnement).
    // Si le canvas n'est pas encore monté (premier chargement), startSituation reste null
    // et sera capturé dans App.js lors de l'événement app:started-changed.
    const workspaceData = app.workspace.data;
    const canvasReady =
      workspaceData?.canvasSize?.width > 0 &&
      workspaceData?.canvasSize?.height > 0;

    appActions.setHistoryState({
      startSituation: canvasReady ? workspaceData : null,
      startSettings: { ...app.settings, ...config.default.settings },
      steps: [],
      currentIndex: -1,
      canUndo: false,
      canRedo: false,
    });

    // Synchroniser avec les signaux Lit
    appActions.setLoading(false);
    appActions.setEnvironmentConfig(config.default);
    appActions.setEnvironmentModules(config.default.modules);

    // Émettre événement de succès
    emitEvent('environment:loaded', {
      name,
      environment,
      modules: config.default.modules,
    });

    if (import.meta.env.DEV)
      console.log(`Environnement "${name}" chargé avec succès`);
  } catch (error) {
    console.error(
      `Erreur lors du chargement de l'environnement "${name}":`,
      error,
    );

    appActions.setLoading(false);
    appActions.setError(error.message);

    // Émettre événement d'erreur
    emitEvent('environment:error', { name, error });

    // Notifier l'utilisateur
    window.dispatchEvent(
      new CustomEvent('show-notif', {
        detail: {
          message: `Erreur lors du chargement de l'environnement: ${error.message}`,
        },
      }),
    );

    throw error;
  }
};

const loadModules = async (list) => {
  try {
    if (!Array.isArray(list)) {
      throw new Error('Liste de modules invalide: un tableau est requis');
    }

    if (list.length === 0) {
      console.warn('Aucun module à charger');
      tools.set([]);
      return;
    }

    // Émettre événement de début de chargement des modules
    emitEvent('modules:loading', { modules: list });

    const loadedModules = [];
    const failedModules = [];

    for (const moduleName of list) {
      try {
        if (typeof moduleName !== 'string' || !moduleName) {
          failedModules.push({
            name: moduleName,
            error: 'Nom invalide: une chaîne non vide est requise',
          });
          continue;
        }

        // Charger le module
        let module;
        try {
          module = await import(`../${moduleName}/index.js`);
        } catch (moduleError) {
          failedModules.push({
            name: moduleName,
            error: moduleError.message,
          });
          continue;
        }

        const toolMetadata = extractToolMetadata(module);
        if (toolMetadata) {
          loadedModules.push(toolMetadata);
        } else {
          failedModules.push({
            name: moduleName,
            error: 'Structure de module invalide',
          });
        }
      } catch (error) {
        console.error(
          `Erreur lors du chargement du module "${moduleName}":`,
          error,
        );
        failedModules.push({
          name: moduleName,
          error: error.message,
        });
      }
    }

    tools.set(loadedModules);

    // Émettre événements de résultat
    if (loadedModules.length > 0) {
      emitEvent('modules:loaded', {
        modules: loadedModules,
        total: list.length,
        loaded: loadedModules.length,
      });
    }

    if (failedModules.length > 0) {
      emitEvent('modules:failed', {
        failed: failedModules,
        total: list.length,
      });
    }

    if (import.meta.env.DEV)
      console.log(
        `${loadedModules.length} modules chargés avec succès sur ${list.length} demandés`,
      );

    if (failedModules.length > 0) {
      console.warn('Modules ayant échoué:', failedModules);
    }
  } catch (error) {
    console.error('Erreur lors du chargement des modules:', error);
    tools.set([]);
    emitEvent('modules:error', { error });
    throw error;
  }
};

/**
 * Environnement de travail: Grandeurs, Tangram, Cube... Un environnement
 * détermine les familles de figures que l'on peut utiliser, et les actions que
 * l'on peut réaliser.
 */
export class Environment {
  constructor({ name, extensions, themeColor, themeColorSoft, textColor }) {
    const invalidParams = [];
    if (typeof name !== 'string' || !name) invalidParams.push('name requis (chaîne)');
    if (themeColor !== undefined && !isValidColor(themeColor)) invalidParams.push('themeColor invalide');
    if (themeColorSoft !== undefined && !isValidColor(themeColorSoft)) invalidParams.push('themeColorSoft invalide');
    if (textColor !== undefined && !isValidColor(textColor)) invalidParams.push('textColor invalide');

    if (invalidParams.length > 0) {
      console.warn("Paramètres d'environnement invalides:", invalidParams);
    }

    this.name = name;
    this.extensions = extensions;

    // Appliquer le thème avec validation
    this.applyTheme(themeColor, themeColorSoft, textColor);

    // Émettre événement de création d'environnement
    emitEvent('environment:created', {
      name: this.name,
      extensions: this.extensions,
      theme: { themeColor, themeColorSoft, textColor },
    });
  }

  /**
   * Appliquer le thème à l'environnement
   * @param {string} themeColor - Couleur principale
   * @param {string} themeColorSoft - Couleur secondaire
   * @param {string} textColor - Couleur du texte
   */
  applyTheme(themeColor, themeColorSoft, textColor) {
    try {
      if (themeColor) {
        document.documentElement.style.setProperty('--theme-color', themeColor);
      }
      if (themeColorSoft) {
        document.documentElement.style.setProperty(
          '--theme-color-soft',
          themeColorSoft,
        );
        // Mettre à jour la meta theme-color
        const metaThemeColor = document.querySelector(
          'meta[name="theme-color"]',
        );
        if (metaThemeColor) {
          metaThemeColor.setAttribute('content', themeColorSoft);
        }
      }
      if (textColor) {
        document.documentElement.style.setProperty('--text-color', textColor);
      }

      emitEvent('environment:theme-applied', {
        themeColor,
        themeColorSoft,
        textColor,
      });
    } catch (error) {
      console.error("Erreur lors de l'application du thème:", error);
      emitEvent('environment:theme-error', { error });
    }
  }

  /**
   * Obtenir les informations de l'environnement
   * @returns {object}
   */
  getInfo() {
    return {
      name: this.name,
      extensions: this.extensions,
      theme: {
        themeColor:
          document.documentElement.style.getPropertyValue('--theme-color'),
        themeColorSoft:
          document.documentElement.style.getPropertyValue('--theme-color-soft'),
        textColor:
          document.documentElement.style.getPropertyValue('--text-color'),
      },
    };
  }

  /**
   * Nettoyer l'environnement
   */
  cleanup() {
    emitEvent('environment:cleanup', { name: this.name });
  }
}
