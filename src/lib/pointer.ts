/** True on a device with a mouse or trackpad (false where the browser has no `matchMedia`). */
export const hasFinePointer = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;

/** True when a key press is aimed at somewhere the visitor types, so shortcuts must leave it be. */
export const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.closest('[contenteditable]:not([contenteditable="false"])') !== null);
