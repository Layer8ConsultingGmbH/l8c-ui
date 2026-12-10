import { type Mock, afterEach, beforeEach, vi } from 'vitest';

/** Replaces `console.warn` with a silent mock for every test of the surrounding `describe`; call it there, not inside a test */
export function spyOnConsoleWarn(): Mock<typeof console.warn> {
  const warn = vi.fn<typeof console.warn>();
  let original: typeof console.warn;

  beforeEach(() => {
    warn.mockClear();
    original = console.warn;
    console.warn = warn;
  });
  afterEach(() => {
    console.warn = original;
  });

  return warn;
}
