import { vi } from 'vitest';
import manifest from '../../manifest.json';
import type { Stored } from '../storage';

type Listener = (message: object, sender: object, reply: (answer: unknown) => void) => boolean;

type AlarmListener = (alarm: { name: string }) => void;

// The few browser features that the extension uses.
export function installFakeChrome(stored: Partial<Stored> = {}) {
  const data = structuredClone(stored) as Record<string, unknown>;
  const listeners: Listener[] = [];
  const alarmListeners: AlarmListener[] = [];
  const setAccessLevel = vi.fn();
  const createDocument = vi.fn(async () => {});
  const event = () => ({ addListener: vi.fn() });

  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: async () => structuredClone(data),
        set: async (patch: object) => void Object.assign(data, structuredClone(patch)),
        setAccessLevel,
      },
    },
    alarms: {
      create: vi.fn(),
      onAlarm: { addListener: (listener: AlarmListener) => alarmListeners.push(listener) },
    },
    offscreen: {
      Reason: { DOM_PARSER: 'DOM_PARSER' },
      createDocument,
      closeDocument: async () => {},
    },
    contextMenus: { create: vi.fn(), onClicked: event() },
    commands: { onCommand: event() },
    runtime: {
      id: 'gloss',
      getURL: (path: string) => `chrome-extension://gloss/${path}`,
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
  const ring = (name: string) => {
    for (const listener of alarmListeners) listener({ name });
  };
  return { data: data as Partial<Stored>, ask, ring, createDocument, setAccessLevel };
}
