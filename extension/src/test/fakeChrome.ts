import { vi } from 'vitest';
import manifest from '../../manifest.json';
import type { Stored } from '../storage';

type Listener = (message: object, sender: object, reply: (answer: unknown) => void) => boolean;

// The few browser features that the extension uses.
export function installFakeChrome(stored: Partial<Stored> = {}) {
  const data = structuredClone(stored) as Record<string, unknown>;
  const listeners: Listener[] = [];
  const setAccessLevel = vi.fn();
  const event = () => ({ addListener: vi.fn() });

  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: async () => structuredClone(data),
        set: async (patch: object) => void Object.assign(data, structuredClone(patch)),
        setAccessLevel,
      },
    },
    alarms: { create: vi.fn(), onAlarm: event() },
    contextMenus: { create: vi.fn(), onClicked: event() },
    commands: { onCommand: event() },
    runtime: {
      id: 'gloss',
      getManifest: () => manifest,
      onStartup: event(),
      onInstalled: event(),
      onMessage: { addListener: (listener: Listener) => listeners.push(listener) },
      sendMessage: vi.fn(),
    },
  });

  // Sends a message the way a page or the popup would.
  const ask = (type: string, body: object = {}, sender: object = {}) =>
    new Promise<unknown>(resolve => {
      const isAnswered = listeners.some(listener => listener({ ...body, type }, sender, resolve));
      if (!isAnswered) resolve('ignored');
    });
  return { data: data as Partial<Stored>, ask, setAccessLevel };
}
