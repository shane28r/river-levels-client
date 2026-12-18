import { act, renderHook } from '@testing-library/react';
import { POPUP_GRACE_MS, useHoverPopup } from './useHoverPopup';

describe('useHoverPopup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = () => renderHook(() => useHoverPopup<string>());

  it('starts closed and opens at once on hover', () => {
    const { result } = setup();
    expect(result.current.item).toBeNull();
    act(() => result.current.hover('a'));
    expect(result.current.item).toBe('a');
  });

  it('stays open for the grace period after the pointer leaves, then closes', () => {
    const { result } = setup();
    act(() => result.current.hover('a'));
    act(() => result.current.hover(null));
    act(() => {
      vi.advanceTimersByTime(POPUP_GRACE_MS - 1);
    });
    expect(result.current.item).toBe('a');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.item).toBeNull();
  });

  it('stays open while the pointer is over the popup', () => {
    const { result } = setup();
    act(() => result.current.hover('a'));
    act(() => result.current.hover(null));
    act(() => result.current.popupHandlers.onMouseEnter());
    act(() => {
      vi.advanceTimersByTime(POPUP_GRACE_MS * 10);
    });
    expect(result.current.item).toBe('a');
  });

  it('closes after the grace period once the pointer leaves the popup', () => {
    const { result } = setup();
    act(() => result.current.hover('a'));
    act(() => result.current.popupHandlers.onMouseEnter());
    act(() => result.current.popupHandlers.onMouseLeave());
    act(() => {
      vi.advanceTimersByTime(POPUP_GRACE_MS - 1);
    });
    expect(result.current.item).toBe('a');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.item).toBeNull();
  });

  it('switches to another item at once and cancels a pending close', () => {
    const { result } = setup();
    act(() => result.current.hover('a'));
    act(() => result.current.hover(null));
    act(() => result.current.hover('b'));
    expect(result.current.item).toBe('b');
    act(() => {
      vi.advanceTimersByTime(POPUP_GRACE_MS * 2);
    });
    expect(result.current.item).toBe('b');
  });

  it('leaves no timer behind on unmount', () => {
    const { result, unmount } = setup();
    act(() => result.current.hover('a'));
    act(() => result.current.hover(null));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
