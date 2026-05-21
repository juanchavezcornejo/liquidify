import { describe, expect, it } from 'vitest';
import { engine } from './index';

describe('@liquidify/glass entry', () => {
  it('exports the null placeholder until the four-layer engine lands', () => {
    expect(engine).toBeNull();
  });
});
