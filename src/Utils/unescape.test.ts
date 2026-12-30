import { expect, it } from 'vitest';
import { unescapePart } from './unescape';

it('leaves a stray % as it is', () => {
  expect(unescapePart('mr%2Emime')).toBe('mr.mime');
  expect(unescapePart('%')).toBe('%');
});
