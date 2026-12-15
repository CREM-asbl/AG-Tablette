import { cachedModulesByTheme, cachedThemes } from '../store/notions';
import {
  getAllModules,
  getAllThemes,
  saveModule,
} from '../utils/indexeddb-activities.js';

export async function initializeCachesFromIndexedDB() {
  try {
    const savedThemes = await getAllThemes();
    if (savedThemes && savedThemes.length > 0) {
      cachedThemes.set(savedThemes.map((theme) => ({ id: theme.id, ...theme.data })));
    }

    const savedModules = await getAllModules();
    if (savedModules && savedModules.length > 0) {
      const modulesByTheme = {};
      savedModules.forEach((module) => {
        const themeId = module.data?.theme || module.theme;

        if (!modulesByTheme[themeId]) {
          modulesByTheme[themeId] = [];
        }
        modulesByTheme[themeId].push({ id: module.id, ...module.data });
      });

      const sequences = Object.entries(modulesByTheme).map(([theme, modules]) => ({
        theme,
        modules,
      }));
      cachedModulesByTheme.set(sequences);
    }
  } catch (error) {
    console.warn(
      "Erreur lors de l'initialisation des caches depuis IndexedDB:",
      error,
    );
  }
}

export async function saveModulesToIndexedDB(modules, themeId) {
  try {
    for (const module of modules) {
      const cleanedModule = JSON.parse(
        JSON.stringify({ ...module, theme: themeId }),
      );
      await saveModule(module.id, cleanedModule);
    }
  } catch (error) {
    console.warn('Erreur lors de la sauvegarde des modules:', error);
  }
}

// Note : la synchronisation serveur des thèmes/modules est assurée par
// activity-sync.ts (syncActivitiesInBackground), qui persiste dans IndexedDB
// puis ré-appelle initializeCachesFromIndexedDB() pour rafraîchir les signaux
// mémoire. Il n'y a donc pas de second chemin de sync ici.