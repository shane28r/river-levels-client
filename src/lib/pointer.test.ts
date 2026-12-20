import { hasFinePointer, isEditableTarget } from './pointer';

describe('hasFinePointer', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is false without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(hasFinePointer()).toBe(false);
  });

  it.each([true, false])('follows (pointer: fine) when it is %s', (matches) => {
    const matchMedia = vi.fn().mockReturnValue({ matches });
    vi.stubGlobal('matchMedia', matchMedia);
    expect(hasFinePointer()).toBe(matches);
    expect(matchMedia).toHaveBeenCalledWith('(pointer: fine)');
  });
});

describe('isEditableTarget', () => {
  const element = (html: string, selector: string) => {
    document.body.innerHTML = html;
    return document.querySelector(selector);
  };

  it.each([
    ['<input id="t">', true],
    ['<textarea id="t"></textarea>', true],
    ['<select id="t"></select>', true],
    ['<div contenteditable="true"><span id="t">x</span></div>', true],
    ['<div contenteditable=""><span id="t">x</span></div>', true],
    ['<div contenteditable="false"><span id="t">x</span></div>', false],
    ['<button id="t">x</button>', false],
  ])('%s is %s', (html, expected) => {
    expect(isEditableTarget(element(html, '#t'))).toBe(expected);
  });

  it('is false for no target or a non-element', () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(window)).toBe(false);
  });
});
