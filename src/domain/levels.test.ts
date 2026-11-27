// src/domain/levels.test.ts
import { describe, expect, it } from 'vitest';
import { clampBattery, getLevel, LEVELS, needsSupport, SAFETY_THRESHOLD } from './levels';

describe('levels', () => {
  it.each([
    [0, 0], [4, 0], [5, 1], [14, 1], [15, 2], [29, 2], [30, 3], [49, 3],
    [50, 4], [69, 4], [70, 5], [84, 5], [85, 6], [94, 6], [95, 7], [100, 7],
  ])('battery %i maps to L%i', (battery, id) => {
    expect(getLevel(battery).id).toBe(id);
  });

  it('covers 0..100 without gaps or overlaps', () => {
    for (let v = 0; v <= 100; v += 1) {
      expect(LEVELS.filter((l) => v >= l.min && v < l.max)).toHaveLength(1);
    }
  });

  it('clamps and rounds out-of-range and invalid input', () => {
    expect(clampBattery(-20)).toBe(0);
    expect(clampBattery(140)).toBe(100);
    expect(clampBattery(42.6)).toBe(43);
    expect(clampBattery(Number.NaN)).toBe(0);
  });

  it('flags support exactly below the safety threshold', () => {
    expect(SAFETY_THRESHOLD).toBe(15);
    expect(needsSupport(14)).toBe(true);
    expect(needsSupport(15)).toBe(false);
  });
});
