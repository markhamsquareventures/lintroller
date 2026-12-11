import { bind, play, setEnabled, type SoundName } from 'cuelume';
import { useSyncExternalStore } from 'react';

const storageKey = 'lintroller:sound';
const listeners = new Set<() => void>();
let soundsEnabled = true;

type SoundStorage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Sound is on until the visitor turns it off. */
export function readSoundPreference(storage: SoundStorage): boolean {
  return storage.getItem(storageKey) !== 'off';
}

/** The sounds that code plays. The data-cuelume-* attributes play the press, release and toggle sounds. */
const cues = { add: 'droplet', remove: 'tick', open: 'page', close: 'whisper' } as const satisfies Record<string, SoundName>;

export function cue(name: keyof typeof cues): void {
  play(cues[name]);
}

/** Each page calls this once. */
export function startSounds(storage: SoundStorage = window.localStorage): void {
  soundsEnabled = readSoundPreference(storage);
  setEnabled(soundsEnabled);
  bind();
}

export function setSounds(enabled: boolean, storage: SoundStorage = window.localStorage): void {
  soundsEnabled = enabled;
  storage.setItem(storageKey, enabled ? 'on' : 'off');
  setEnabled(enabled);
  listeners.forEach((listener) => listener());
}

const subscribe = (callback: () => void) => {
  listeners.add(callback);

  return () => listeners.delete(callback);
};

export function useSoundsEnabled(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => soundsEnabled,
    () => true,
  );
}
