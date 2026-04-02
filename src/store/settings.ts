import { createSignal } from 'solid-js';

function createStoredSignal<T>(
  key: string,
  defaultValue: T,
  serialize = JSON.stringify,
  deserialize = JSON.parse
) {
  const stored = localStorage.getItem(key);
  const [value, setValue] = createSignal<T>(
    stored !== null ? deserialize(stored) : defaultValue
  );

  function set(v: T) {
    setValue(v as any);
    localStorage.setItem(key, serialize(v));
  }

  return [value, set] as const;
}

export const [showSubtasksOnCards, setShowSubtasksOnCards] = createStoredSignal(
  'tavla-subtasks-on-cards',
  false
);

export const [columnWidth, setColumnWidth] = createStoredSignal(
  'tavla-column-width',
  280
);
