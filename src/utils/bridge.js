import { createCapacitorBridge } from './capacitorBridge';

let fallbackBridge = null;

/**
 * Unified accessor for the platform bridge:
 * - Electron desktop -> returns `window.athkarAPI`
 * - Android (Capacitor) / Browser -> returns offline `capacitorBridge`
 * - Node / Vitest headless -> returns `null`
 * @returns {any|null}
 */
export function getAthkarAPI() {
  if (typeof window === 'undefined') {
    return null;
  }
  if (window.athkarAPI) {
    return window.athkarAPI;
  }
  if (!fallbackBridge) {
    fallbackBridge = createCapacitorBridge();
  }
  return fallbackBridge;
}
