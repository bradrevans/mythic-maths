import { describe, expect, it } from 'vitest';
import { classifyError } from '../../engine/errorClassifier';

describe('errorClassifier', () => {
  it('returns null when answer is correct or null', () => {
    expect(classifyError(6, 7, 42)).toBeNull();
    expect(classifyError(6, 7, null)).toBeNull();
  });

  it('classifies ADDITION_CONFUSION', () => {
    expect(classifyError(6, 2, 8)).toBe('ADDITION_CONFUSION');
    expect(classifyError(6, 6, 12)).toBe('ADDITION_CONFUSION'); // square fact 6x6
  });

  it('classifies OFF_BY_ONE_FACTOR', () => {
    expect(classifyError(7, 8, 49)).toBe('OFF_BY_ONE_FACTOR'); // 7*7
    expect(classifyError(6, 6, 30)).toBe('OFF_BY_ONE_FACTOR'); // 6*5
    expect(classifyError(6, 6, 42)).toBe('OFF_BY_ONE_FACTOR'); // 6*7
  });

  it('classifies DIGIT_REVERSAL', () => {
    expect(classifyError(3, 7, 12)).toBe('DIGIT_REVERSAL'); // 21 -> 12
    expect(classifyError(4, 6, 42)).toBe('DIGIT_REVERSAL'); // 24 -> 42
  });

  it('classifies TENS_PLACE_ERROR', () => {
    expect(classifyError(7, 8, 46)).toBe('TENS_PLACE_ERROR'); // 56 - 10
    expect(classifyError(7, 8, 66)).toBe('TENS_PLACE_ERROR'); // 56 + 10
  });

  it('classifies CLASSIC_TRAP_NEIGHBOUR', () => {
    expect(classifyError(7, 8, 54)).toBe('CLASSIC_TRAP_NEIGHBOUR'); // 56 - 2
    expect(classifyError(6, 6, 38)).toBe('CLASSIC_TRAP_NEIGHBOUR'); // 36 + 2
  });

  it('classifies WRONG_MULTIPLE', () => {
    expect(classifyError(7, 8, 40)).toBe('WRONG_MULTIPLE'); // multiple of 8 (not off-by-one)
  });

  it('falls back to OTHER', () => {
    expect(classifyError(7, 8, 19)).toBe('OTHER');
  });
});
