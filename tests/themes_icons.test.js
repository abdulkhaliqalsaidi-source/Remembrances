import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { useAppStore } from '../src/stores/appStore.js';
import { MDI_ICON_PATHS } from '../src/utils/icons.js';

const require = createRequire(import.meta.url);
const storeModule = require('../electron/store.js');

function makeMemoryStore() {
  const data = storeModule.createDefaultStoreData();
  return {
    get(key) {
      return data[key];
    },
    set(key, val) {
      data[key] = val;
    },
  };
}

describe('4 Themes, New Settings & Backwards Compatibility', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    storeModule.setStoreForTesting(makeMemoryStore());
  });

  it('resolves all 4 themes plus system mode accurately in appStore', async () => {
    const appStore = useAppStore();

    await appStore.updateSettings({ theme: 'light' });
    expect(appStore.resolvedThemeName).toBe('athkarLight');

    await appStore.updateSettings({ theme: 'dark' });
    expect(appStore.resolvedThemeName).toBe('athkarDark');

    await appStore.updateSettings({ theme: 'sepia' });
    expect(appStore.resolvedThemeName).toBe('athkarSepia');

    await appStore.updateSettings({ theme: 'oled' });
    expect(appStore.resolvedThemeName).toBe('athkarOled');

    await appStore.updateSettings({ numeralStyle: 'arab', tasbihMaterial: 'wood' });
    expect(appStore.numeralStyle).toBe('arab');
    expect(appStore.settings.tasbihMaterial).toBe('wood');
  });

  it('preserves backwards compatibility when importing legacy v1 backup without new fields', () => {
    const imported = storeModule.importBackup({
      app: 'athkar-app',
      settings: {
        theme: 'sepia',
        fontScale: 3,
      },
      favorites: ['morning-001'],
    });
    expect(imported.settings.theme).toBe('sepia');
    expect(imported.settings.fontScale).toBe(3);
    expect(imported.settings.numeralStyle).toBe('latn');
    expect(imported.settings.tasbihMaterial).toBe('jade');
    expect(imported.settings.pureReadingMode).toBe(false);
    expect(imported.favorites).toEqual(['morning-001']);
  });

  it('detects desktop vs phone mode accurately from platform', () => {
    const appStore = useAppStore();
    expect(appStore.isDesktopPlatform).toBe(true);
    expect(appStore.isPhoneMode).toBe(false);

    appStore.appInfo = { ...appStore.appInfo, platform: 'android' };
    expect(appStore.isDesktopPlatform).toBe(false);
    expect(appStore.isPhoneMode).toBe(true);

    appStore.appInfo = { ...appStore.appInfo, platform: 'web' };
    expect(appStore.isDesktopPlatform).toBe(false);
    expect(appStore.isPhoneMode).toBe(true);
  });
});

describe('Tree-shaken SVG Icons Integrity', () => {
  it('includes a non-empty SVG path for every mdi-* icon used in src/', () => {
    const srcRoot = path.resolve(__dirname, '../src');
    const usedIcons = new Set();

    function walk(dir) {
      for (const entry of fs.readdirSync(dir)) {
        const full = path.join(dir, entry);
        if (fs.statSync(full).isDirectory()) {
          walk(full);
        } else if (full.endsWith('.vue') || full.endsWith('.js')) {
          if (full.endsWith('icons.js')) continue;
          const content = fs.readFileSync(full, 'utf8');
          for (const match of content.matchAll(/mdi-[a-z0-9-]+/g)) {
            if (match[0] !== 'mdi-set' && match[0] !== 'mdi-') {
              usedIcons.add(match[0]);
            }
          }
        }
      }
    }

    walk(srcRoot);
    expect(usedIcons.size).toBeGreaterThan(20);
    for (const icon of usedIcons) {
      expect(typeof MDI_ICON_PATHS[icon], `Missing SVG path for ${icon}`).toBe('string');
      expect(MDI_ICON_PATHS[icon].length, `Empty SVG path for ${icon}`).toBeGreaterThan(5);
    }
  });
});
