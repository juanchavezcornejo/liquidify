import { describe, expect, it } from 'vitest';
import { tokens } from './index';

describe('@liquidify/tokens entry', () => {
  it('exports the null placeholder until Style Dictionary outputs land', () => {
    expect(tokens).toBeNull();
  });
});
