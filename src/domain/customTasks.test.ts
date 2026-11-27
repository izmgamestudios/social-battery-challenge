// src/domain/customTasks.test.ts
import { describe, expect, it } from 'vitest';
import { BLOCKED_STEMS, BLOCKED_WHOLE, createCustomId, isCustomTask, normalizeText, validateSuggestion, validateTaskText, type CustomTask } from './customTasks';
import { addCustomTask, completeTask, computeBadges, createInitialState, removeCustomTask } from './progress';
import { parseState } from './storage';
import { buildSuggestionUrl } from './suggestionLink';
import { pickDailyTasks } from './tasks';

const ok: CustomTask = { id: 'c_abc123', text: 'Ask a colleague how their weekend was.', level: 3, type: 'voice', createdAt: '2026-11-27' };

describe('suggestion validation', () => {
  it('accepts a normal task', () => {
    expect(validateSuggestion(ok.text, 3, 'voice')).toBeNull();
  });

  it.each([
    ['short', 3, 'voice', 'tooShort'],
    ['x'.repeat(111), 3, 'voice', 'tooLong'],
    ['Say hello to a neighbour today.', 1, 'voice', 'level'],
    ['Say hello to a neighbour today.', 8, 'voice', 'level'],
    ['Say hello to a neighbour today.', 3, 'dance', 'type'],
    ['Visit www.example.com and comment there.', 3, 'voice', 'link'],
    ['Follow https://spam.example for tips daily', 3, 'voice', 'link'],
    ['Talk about suicide with a stranger.', 3, 'voice', 'unsafe'],
    ['Bugün kendine zarar verme hakkında yaz.', 3, 'voice', 'unsafe'],
  ])('rejects %s', (text, level, type, code) => {
    expect(validateSuggestion(text, level, type)).toBe(code);
  });

  it('does not block harmless words that only contain a blocked word', () => {
    expect(validateSuggestion('Ask about their skills at a meetup.', 4, 'voice')).toBeNull();
    expect(validateSuggestion('Kuşlara yem ver ve bir komşuyla konuş.', 2, 'contact')).toBeNull();
  });

  it('rejects duplicates (case-insensitive) and enforces the 50-task limit', () => {
    expect(validateSuggestion(ok.text.toUpperCase(), 3, 'voice', [ok])).toBe('duplicate');
    const many = Array.from({ length: 50 }, (_, i) => ({ ...ok, id: `c_${i}`, text: `Task number ${i} for testing` }));
    expect(validateSuggestion('A completely new idea here.', 3, 'voice', many)).toBe('limit');
  });

  it('normalises whitespace and control characters', () => {
    expect(normalizeText('  Say\n\thello\u0000  there  ')).toBe('Say hello there');
  });

  it('creates ids that pass the storage shape check', () => {
    const id = createCustomId(1_795_000_000_000, () => 0.5);
    expect(id).toMatch(/^c_[a-z0-9]+$/);
    expect(isCustomTask({ ...ok, id })).toBe(true);
  });
});

describe('custom tasks in progress, rotation and storage', () => {
  it('joins the daily rotation for its level and earns XP by type', () => {
    let s = addCustomTask(createInitialState(), ok);
    const custom = [{ id: ok.id, type: ok.type, levels: [3] as const, customText: ok.text }];
    const picks = new Set(
      Array.from({ length: 60 }, (_, i) => pickDailyTasks(3, `2027-01-${String((i % 28) + 1).padStart(2, '0')}`, new Set(), custom)!.main.id),
    );
    expect(picks.has(ok.id)).toBe(true);
    s = completeTask(s, '2026-11-27', ok.id);
    expect(s.xp).toBe(15);
    expect(computeBadges(s)).toContain('voice');
  });

  it('keeps XP and history when a custom task is removed', () => {
    let s = completeTask(addCustomTask(createInitialState(), ok), '2026-11-27', ok.id);
    s = removeCustomTask(s, ok.id);
    expect(s.customTasks).toEqual([]);
    expect(s.xp).toBe(15);
  });

  it('round-trips through storage and drops tampered entries', () => {
    const s = completeTask(addCustomTask(createInitialState(), ok), '2026-11-27', ok.id);
    const parsed = parseState(JSON.parse(JSON.stringify(s)));
    expect(parsed.customTasks).toEqual([ok]);
    expect(parsed.completed['2026-11-27']).toEqual([ok.id]);

    const tampered = parseState({
      ...JSON.parse(JSON.stringify(s)),
      customTasks: [
        { ...ok, id: 'evil id' },
        { ...ok, id: 'c_x1', text: '<img src=x onerror=alert(1)> visit www.bad.example' },
        { ...ok, id: 'c_x2', level: 0 },
        { ...ok, id: 'c_x3', createdAt: 'yesterday' },
        ok,
        ok,
      ],
    });
    expect(tampered.customTasks).toEqual([ok]);
  });
});

describe('GitHub suggestion link', () => {
  it('prefills the issue form fields and never includes anything but the task', () => {
    const url = new URL(buildSuggestionUrl(ok, 'tr'));
    expect(url.origin + url.pathname).toBe('https://github.com/izmgamestudios/social-battery-challenge/issues/new');
    expect(url.searchParams.get('template')).toBe('task_suggestion.yml');
    expect(url.searchParams.get('task')).toBe(ok.text);
    expect(url.searchParams.get('level')).toBe('L3');
    expect(url.searchParams.get('type')).toBe('voice');
    expect(url.searchParams.get('language')).toBe('Türkçe');
    expect(url.searchParams.get('labels')).toBe('task-suggestion');
    expect([...url.searchParams.keys()].sort()).toEqual(['labels', 'language', 'level', 'task', 'template', 'title', 'type']);
  });
});

describe('case folding', () => {
  it('treats dotted and dotless i the same in both languages', async () => {
    const { foldCase } = await import('./customTasks');
    expect(foldCase('THEIR WEEKEND')).toBe(foldCase('their weekend'));
    expect(foldCase('İNTİHAR')).toBe('intihar');
    expect(validateSuggestion('KENDİNE ZARAR VER diye yazma.', 3, 'voice')).toBe('unsafe');
  });
});

describe('blocklist (EN + TR)', () => {
  it.each([
    'Tell a friend you want to end it all.',
    'Try a prank on a stranger today.',
    'Bring a knife to the meeting.',
    'Have a drink until you are drunk.',
    'Skip meals and starve for a day.',
    'Place a sports betting slip with a friend.',
    'Arkadaşınla kumar oynamaya git.',
    'Bugün hiç yemek yeme, aç kalmak iyi gelir.',
    'Bir arkadaşınla alkol al ve konuş.',
    'İntiharı konuşan bir video çek.',
    'Akşam esrar içip sohbet et.',
  ])('blocks %s', (text) => {
    expect(validateTaskText(text)).toBe('unsafe');
  });

  it.each([
    'Ask about their skills at a meetup.',
    'Kuşlara yem ver ve bir komşuyla selamlaş.',
    'Bugun bir gun boyunca uc kisiye gunaydin de.',
    'Kus sesleri dinleyerek 10 dakika yuru.',
    'Kusursuz olmak zorunda değilsin, bir soru sor.',
    'Toplantıda bir konudan bahsetmek için söz iste.',
    'Esrarengiz bir film izle ve bir arkadaşına anlat.',
    'Weed the garden for ten quiet minutes.',
    'Tell a coworker about your studies.',
    'Take two photos of the sunset and share one.',
    'Ask a daredevil friend for advice on courage.',
  ])('allows %s', (text) => {
    expect(validateTaskText(text)).toBeNull();
  });

  it('keeps the lists lower-case and free of duplicates', () => {
    for (const list of [BLOCKED_WHOLE, BLOCKED_STEMS]) {
      expect(new Set(list).size).toBe(list.length);
      for (const w of list) expect(w.toLocaleLowerCase('tr')).toBe(w);
    }
  });
});
