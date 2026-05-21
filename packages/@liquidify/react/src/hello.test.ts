import { describe, expect, it } from 'vitest';
import { _react } from './index';

describe('@liquidify/react entry', () => {
  it('exports the null placeholder until the first component lands', () => {
    expect(_react).toBeNull();
  });
});
