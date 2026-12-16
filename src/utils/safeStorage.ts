/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Safe storage wrapper to prevent crashes in private tabs or restricted iframe environments
const createSafeStorage = (type: 'localStorage' | 'sessionStorage') => {
  const memoryStore: Record<string, string> = {};
  
  const isSupported = (() => {
    try {
      if (typeof window === 'undefined' || !window[type]) {
        return false;
      }
      const testKey = '__storage_test__';
      window[type].setItem(testKey, testKey);
      window[type].removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  })();

  return {
    getItem(key: string): string | null {
      if (isSupported) {
        try {
          return window[type].getItem(key);
        } catch (e) {
          // Fallback to memory
        }
      }
      return key in memoryStore ? memoryStore[key] : null;
    },
    setItem(key: string, value: string): void {
      if (isSupported) {
        try {
          window[type].setItem(key, value);
          return;
        } catch (e) {
          // Fallback to memory
        }
      }
      memoryStore[key] = value;
    },
    removeItem(key: string): void {
      if (isSupported) {
        try {
          window[type].removeItem(key);
          return;
        } catch (e) {
          // Fallback to memory
        }
      }
      delete memoryStore[key];
    },
    clear(): void {
      if (isSupported) {
        try {
          window[type].clear();
          return;
        } catch (e) {
          // Fallback to memory
        }
      }
      Object.keys(memoryStore).forEach(key => delete memoryStore[key]);
    }
  };
};

export const safeLocalStorage = createSafeStorage('localStorage');
export const safeSessionStorage = createSafeStorage('sessionStorage');
