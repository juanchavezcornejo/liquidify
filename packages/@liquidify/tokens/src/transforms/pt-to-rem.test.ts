import { describe, expect, it } from 'vitest';
import { ptToRem, ptToRemFilter, PT_REM_RATIO } from './pt-to-rem';

describe('ptToRem', () => {
  it('converts 16pt → 1rem', () => {
    expect(ptToRem('16pt')).toBe('1rem');
  });

  it('converts 13pt → 0.8125rem', () => {
    expect(ptToRem('13pt')).toBe('0.8125rem');
  });

  it('converts 8pt → 0.5rem', () => {
    expect(ptToRem('8pt')).toBe('0.5rem');
  });

  it('handles decimal pt values', () => {
    expect(ptToRem('1.5pt')).toBe('0.09375rem');
    expect(ptToRem('0.5pt')).toBe('0.03125rem');
  });

  it('handles negative pt values (letter-spacing tracking)', () => {
    expect(ptToRem('-0.24pt')).toBe('-0.015rem');
  });

  it('converts numeric token values (legacy format)', () => {
    expect(ptToRem(16)).toBe('1rem');
    expect(ptToRem(8)).toBe('0.5rem');
  });

  it('converts composite shadow strings containing pt', () => {
    expect(ptToRem('0 1pt 3pt rgba(0, 0, 0, 0.12)')).toBe(
      '0 0.0625rem 0.1875rem rgba(0, 0, 0, 0.12)',
    );
  });

  it('converts inset shadow strings with pt', () => {
    expect(ptToRem('inset 0 0.5pt 0 rgba(255, 255, 255, 0.40)')).toBe(
      'inset 0 0.03125rem 0 rgba(255, 255, 255, 0.40)',
    );
  });

  it('passes through non-pt string values unchanged', () => {
    expect(ptToRem('#ffffff')).toBe('#ffffff');
    expect(ptToRem('150ms')).toBe('150ms');
    expect(ptToRem('cubic-bezier(0.25, 0.1, 0.25, 1)')).toBe(
      'cubic-bezier(0.25, 0.1, 0.25, 1)',
    );
  });

  it('handles string without pt suffix', () => {
    expect(ptToRem('400')).toBe('400');
    expect(ptToRem('1.15')).toBe('1.15');
  });
});

describe('ptToRemFilter', () => {
  it('matches strings containing pt', () => {
    expect(ptToRemFilter('8pt')).toBe(true);
    expect(ptToRemFilter('-0.24pt')).toBe(true);
    expect(ptToRemFilter('0 1pt 3pt rgba(0,0,0,0.12)')).toBe(true);
  });

  it('matches raw numbers', () => {
    expect(ptToRemFilter(8)).toBe(true);
    expect(ptToRemFilter(16)).toBe(true);
    expect(ptToRemFilter(400)).toBe(true);
  });

  it('rejects strings without pt', () => {
    expect(ptToRemFilter('#ffffff')).toBe(false);
    expect(ptToRemFilter('150ms')).toBe(false);
    expect(ptToRemFilter('cubic-bezier(0.25, 0.1, 0.25, 1)')).toBe(false);
    expect(ptToRemFilter('1.15')).toBe(false);
    expect(ptToRemFilter('400')).toBe(false);
  });

  it('rejects non-string, non-number values', () => {
    expect(ptToRemFilter(null)).toBe(false);
    expect(ptToRemFilter(undefined)).toBe(false);
    expect(ptToRemFilter({})).toBe(false);
    expect(ptToRemFilter(true)).toBe(false);
  });
});

describe('PT_REM_RATIO', () => {
  it('equals 1/16', () => {
    expect(PT_REM_RATIO).toBe(1 / 16);
  });

  it('converts correctly: 16pt * ratio = 1rem', () => {
    expect(16 * PT_REM_RATIO).toBe(1);
  });

  it('converts correctly: 13pt * ratio = 0.8125rem', () => {
    expect(13 * PT_REM_RATIO).toBe(0.8125);
  });
});
