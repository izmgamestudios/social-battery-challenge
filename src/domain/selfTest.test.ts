// src/domain/selfTest.test.ts
import { describe, expect, it } from 'vitest';
import { createInitialState } from './progress';
import {
  getSelfTest,
  getSelfTestTrend,
  isValidAnswers,
  latestSelfTest,
  parseSelfTests,
  recordSelfTest,
  SELF_TEST_QUESTIONS,
  suggestBattery,
  SUGGEST_MAX,
  SUGGEST_MIN,
} from './selfTest';
import { parseState } from './storage';
import { SAFETY_THRESHOLD } from './levels';

describe('selfTest', () => {
  it('has five questions', () => {
    expect(SELF_TEST_QUESTIONS).toHaveLength(5);
  });

  it('never suggests the support range', () => {
    expect(suggestBattery([0, 0, 0, 0, 0])).toBe(SUGGEST_MIN);
    expect(SUGGEST_MIN).toBeGreaterThanOrEqual(SAFETY_THRESHOLD);
    expect(suggestBattery([4, 4, 4, 4, 4])).toBe(SUGGEST_MAX);
    expect(suggestBattery([2, 2, 2, 2, 2])).toBe(55);
  });

  it('is monotonic in the total', () => {
    let prev = -1;
    for (let total = 0; total <= 20; total++) {
      const answers = [0, 0, 0, 0, 0].map((_, i) => Math.max(0, Math.min(4, total - i * 4)));
      const v = suggestBattery(answers);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });

  it('validates answers', () => {
    expect(isValidAnswers([0, 1, 2, 3, 4])).toBe(true);
    expect(isValidAnswers([0, 1, 2, 3])).toBe(false);
    expect(isValidAnswers([0, 1, 2, 3, 5])).toBe(false);
    expect(isValidAnswers([0, 1, 2, 3, 1.5])).toBe(false);
    expect(isValidAnswers('x')).toBe(false);
  });

  it('records one result per week (Monday key) and replaces it on retake', () => {
    let s = recordSelfTest(createInitialState(), '2026-11-27', [1, 1, 1, 1, 1]);
    expect(Object.keys(s.selfTests)).toEqual(['2026-11-23']);
    expect(getSelfTest(s, '2026-11-23')?.suggested).toBe(35);
    s = recordSelfTest(s, '2026-11-29', [3, 3, 3, 3, 3]);
    expect(Object.keys(s.selfTests)).toEqual(['2026-11-23']);
    expect(getSelfTest(s, '2026-11-23')?.suggested).toBe(75);
  });

  it('ignores invalid answers', () => {
    const s0 = createInitialState();
    expect(recordSelfTest(s0, '2026-11-27', [9, 9, 9, 9, 9])).toBe(s0);
  });

  it('builds a 4-week trend ending this week', () => {
    let s = recordSelfTest(createInitialState(), '2026-11-10', [2, 2, 2, 2, 2]);
    s = recordSelfTest(s, '2026-11-27', [4, 4, 4, 4, 4]);
    const trend = getSelfTestTrend(s, '2026-11-27');
    expect(trend.map((p) => p.weekKey)).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23']);
    expect(trend.map((p) => p.suggested)).toEqual([null, 55, null, 95]);
    expect(latestSelfTest(s)).toMatchObject({ weekKey: '2026-11-23', suggested: 95 });
  });

  it('parses stored data, drops bad keys and recomputes suggestions', () => {
    const parsed = parseSelfTests({
      '2026-11-23': { answers: [4, 4, 4, 4, 4], suggested: 3 },
      '2026-11-24': { answers: [1, 1, 1, 1, 1] },
      nope: { answers: [1, 1, 1, 1, 1] },
      '2026-11-16': { answers: [7] },
    });
    expect(parsed).toEqual({ '2026-11-23': { answers: [4, 4, 4, 4, 4], suggested: 95 } });
  });

  it('survives a storage round trip', () => {
    const s = recordSelfTest(createInitialState(), '2026-11-27', [0, 1, 2, 3, 4]);
    const back = parseState(JSON.parse(JSON.stringify(s)));
    expect(back.selfTests).toEqual(s.selfTests);
    expect(parseState({}).selfTests).toEqual({});
  });
});
