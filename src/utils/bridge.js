/**
 * Safe accessor for the Electron preload bridge (works in browser and Node/Vitest environments).
 * @returns {any|null}
 */
export function getAthkarAPI() {
  if (typeof window !== 'undefined' && window.athkarAPI) {
    return window.athkarAPI;
  }
  return null;
}
