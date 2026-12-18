import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** How long a popup stays open after the pointer leaves its point or the popup itself. */
export const POPUP_GRACE_MS = 400;

/**
 * Hover state for a map popup that the pointer can move onto.
 * A new item shows at once; leaving the item or the popup closes it after a grace period,
 * which entering the popup cancels.
 */
export const useHoverPopup = <T>() => {
  const [item, setItem] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const cancelClose = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    timer.current = setTimeout(() => {
      timer.current = undefined;
      setItem(null);
    }, POPUP_GRACE_MS);
  }, [cancelClose]);

  const hover = useCallback(
    (next: T | null) => {
      if (next === null) {
        scheduleClose();
      } else {
        cancelClose();
        setItem(next);
      }
    },
    [cancelClose, scheduleClose],
  );

  useEffect(() => cancelClose, [cancelClose]);

  const popupHandlers = useMemo(
    () => ({ onMouseEnter: cancelClose, onMouseLeave: scheduleClose }),
    [cancelClose, scheduleClose],
  );

  return { item, hover, popupHandlers };
};
