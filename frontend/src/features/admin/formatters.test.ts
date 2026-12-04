import { describe, expect, it } from 'vitest';

import { formatarPeriodo } from './formatters';

describe('formatarPeriodo', () => {
  it('troca AAAA-MM por MM/AAAA', () => {
    expect(formatarPeriodo('2026-03')).toBe('03/2026');
  });

  it('devolve o texto original se não estiver no formato esperado', () => {
    expect(formatarPeriodo('março')).toBe('março');
  });
});