import { describe, expect, it } from 'vitest';
import { PT_REM_RATIO, ptToRem, ptToRemFilter } from './index';

describe('@liquidify/tokens entry', () => {
  it('exports PT_REM_RATIO as 1/16', () => {
    expect(PT_REM_RATIO).toBe(1 / 16);
  });

  it('exports ptToRem transform', () => {
    expect(ptToRem('16pt')).toBe('1rem');
  });

  it('exports ptToRemFilter predicate', () => {
    expect(ptToRemFilter('8pt')).toBe(true);
    expect(ptToRemFilter('#fff')).toBe(false);
  });
});
