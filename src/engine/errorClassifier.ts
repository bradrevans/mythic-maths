import { ErrorPattern } from './types';

/**
 * Classifies an erroneous multiplication answer into one of 7 diagnostic categories.
 * Evaluated in strict order; first match wins. Returns null if answer matches product or is null.
 */
export function classifyError(factorA: number, factorB: number, givenAnswer: number | null): ErrorPattern | null {
  if (givenAnswer === null) return null;
  const correct = factorA * factorB;
  if (givenAnswer === correct) return null;

  // 1. ADDITION_CONFUSION
  if (givenAnswer === factorA + factorB) {
    return 'ADDITION_CONFUSION';
  }

  // 2. OFF_BY_ONE_FACTOR
  if (
    givenAnswer === factorA * (factorB - 1) ||
    givenAnswer === factorA * (factorB + 1) ||
    givenAnswer === (factorA - 1) * factorB ||
    givenAnswer === (factorA + 1) * factorB
  ) {
    return 'OFF_BY_ONE_FACTOR';
  }

  // 3. DIGIT_REVERSAL
  if (correct >= 10 && givenAnswer >= 10) {
    const reversedCorrect = String(correct).split('').reverse().join('');
    if (String(givenAnswer) === reversedCorrect) {
      return 'DIGIT_REVERSAL';
    }
  }

  // 4. TENS_PLACE_ERROR
  if (Math.abs(givenAnswer - correct) === 10) {
    return 'TENS_PLACE_ERROR';
  }

  // 5. CLASSIC_TRAP_NEIGHBOUR
  if (Math.abs(givenAnswer - correct) <= 2) {
    return 'CLASSIC_TRAP_NEIGHBOUR';
  }

  // 6. WRONG_MULTIPLE
  if (givenAnswer > 0 && (givenAnswer % factorA === 0 || givenAnswer % factorB === 0)) {
    return 'WRONG_MULTIPLE';
  }

  // 7. OTHER
  return 'OTHER';
}
