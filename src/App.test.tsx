// src/App.test.tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';
import i18n from './i18n';
import { STORAGE_KEY } from './domain/storage';

const NOW = () => new Date(2026, 10, 27, 12, 0, 0);

const setBattery = (value: number) =>
  fireEvent.change(screen.getByTestId('battery-slider'), { target: { value: String(value) } });

/** Navigates like a person: the bottom bar when the page is there, otherwise the menu. */
const go = (route: string) => {
  const direct = screen.queryByTestId(`bnav-${route}`);
  if (direct) {
    fireEvent.click(direct);
    return;
  }
  fireEvent.click(screen.getByTestId('menu-toggle'));
  fireEvent.click(screen.getByTestId(`menu-${route}`));
};

describe('App', () => {
  it('locks tasks until the first check-in', () => {
    render(<App now={NOW} />);
    expect(screen.getByTestId('task-locked')).toBeInTheDocument();
    expect(screen.queryByText('Today’s task')).not.toBeInTheDocument();
    expect(screen.getByTestId('share-button')).toBeDisabled();
  });

  it('shows support, not tasks, below 15%', () => {
    render(<App now={NOW} />);
    setBattery(10);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.getByTestId('safety-screen')).toBeInTheDocument();
    expect(screen.queryByText('Today’s task')).not.toBeInTheDocument();
    expect(screen.getByText('If you don’t feel safe, call your local emergency number or go to the nearest emergency room.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find a free, confidential helpline near you' })).toHaveAttribute('href', 'https://findahelpline.com');
  });

  it('shows Turkish emergency resources in Turkish', async () => {
    render(<App now={NOW} />);
    await act(async () => { await i18n.changeLanguage('tr'); });
    setBattery(3);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.getByRole('link', { name: 'Şimdi 112’yi ara' })).toHaveAttribute('href', 'tel:112');
    expect(screen.getByRole('link', { name: 'MHRS’den psikiyatri randevusu al' })).toHaveAttribute('href', 'https://www.mhrs.gov.tr');
    expect(document.documentElement.lang).toBe('tr');
  });

  it('gives a level, two tasks and XP after a normal check-in, and persists', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));

    expect(screen.queryByTestId('safety-screen')).not.toBeInTheDocument();
    expect(screen.getByTestId('level-label')).toHaveTextContent('Level 3 · Quiet Observer');
    expect(screen.getByText('Today’s task')).toBeInTheDocument();
    expect(screen.getByText('Recharge step')).toBeInTheDocument();
    expect(screen.getByTestId('save-checkin')).toHaveTextContent('Saved for today');

    const buttons = screen.getAllByRole('button', { name: 'Mark as done' });
    fireEvent.click(buttons[1]); // recharge step: 5 XP
    go('progress');
    expect(screen.getByTestId('stat-streak')).toHaveTextContent('1 day');
    expect(screen.getByTestId('stat-xp')).toHaveTextContent('5');
    expect(screen.getByTestId('badges')).toHaveTextContent('First Step');

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.checkins['2026-11-27']).toBe(40);
    expect(saved.xp).toBe(5);
  });

  it('switches every label to Turkish', async () => {
    render(<App now={NOW} />);
    await act(async () => { await i18n.changeLanguage('tr'); });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sosyal Pil Challenge');
    expect(screen.getByTestId('save-checkin')).toHaveTextContent('Check-in kaydet');
  });

  it('asks for confirmation before resetting data', () => {
    render(<App now={NOW} />);
    setBattery(60);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.queryByTestId('task-locked')).not.toBeInTheDocument();
    go('data');
    fireEvent.click(screen.getByTestId('reset'));
    expect(screen.getByTestId('reset')).toHaveTextContent('Tap again');
    fireEvent.click(screen.getByTestId('reset'));
    go('today');
    expect(screen.getByTestId('task-locked')).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"checkins":{}');
  });
});

describe('App level up', () => {
  it('shows progress, then unlocks a stretch task after 3 level tasks this week', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        checkins: { '2026-11-25': 40, '2026-11-26': 40 },
        completed: { '2026-11-25': ['l3_question'], '2026-11-26': ['l3_no'] },
        xp: 30,
        streak: 2,
        bestStreak: 2,
        lastCheckin: '2026-11-26',
        freezeWeek: null,
        stretchDone: [],
      }),
    );
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));

    expect(screen.getByRole('heading', { name: 'Road to Conversationalist' })).toBeInTheDocument();
    expect(screen.getByTestId('level-progress-text')).toHaveTextContent('2/3 level tasks in the last 7 days');
    expect(screen.queryByText('Stretch task · next level')).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as done' })[0]); // today's L3 main task
    expect(screen.getByTestId('level-progress-text')).toHaveTextContent('Unlocked');
    expect(screen.getByText('Stretch task · next level')).toBeInTheDocument();

    const stretchCard = screen.getByText('Stretch task · next level').closest('article')!;
    fireEvent.click(stretchCard.querySelector('button')!);
    go('progress');
    expect(screen.getByTestId('badges')).toHaveTextContent('Level Up');
  });
});

describe('App ladder, plan and comfort kit', () => {
  it('shows the comfort kit under the support screen and hides plan and map', () => {
    render(<App now={NOW} />);
    setBattery(3);
    fireEvent.click(screen.getByTestId('save-checkin'));
    const kit = screen.getByTestId('comfort-kit');
    expect(kit).toHaveTextContent('While you reach out');
    expect(screen.getAllByTestId(/^comfort-(breath|touch|music|move|nature|pet|draw|shower)$/)).toHaveLength(3);
    // Crisis resources come before the kit in the page order.
    expect(screen.getByTestId('safety-screen').compareDocumentPosition(kit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByTestId('ascent-plan')).not.toBeInTheDocument();
    expect(screen.queryByTestId('level-map')).not.toBeInTheDocument();
    expect(screen.queryByTestId('time-budget')).not.toBeInTheDocument();
  });

  it('gives L1 the full kit', () => {
    render(<App now={NOW} />);
    setBattery(10);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.getByTestId('comfort-kit')).toHaveTextContent('Gentle steps for today');
    expect(screen.getAllByTestId(/^comfort-(breath|touch|music|move|nature|pet|draw|shower)$/)).toHaveLength(8);
  });

  it('shows the time budget, a dated plan and locks levels above the current one', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.getByTestId('time-budget')).toHaveTextContent('Today’s time: 30 min');
    go('plan');
    expect(screen.getByTestId('plan-3')).toHaveAttribute('data-status', 'current');
    expect(screen.getByTestId('plan-2')).toHaveAttribute('data-status', 'done');
    expect(screen.getByTestId('plan-total')).toHaveTextContent('About 13 weeks');
    for (const id of [0, 1, 2, 3]) expect(screen.getByTestId(`level-${id}`)).toHaveAttribute('data-locked', 'false');
    for (const id of [4, 5, 6, 7]) expect(screen.getByTestId(`level-${id}`)).toHaveAttribute('data-locked', 'true');
  });

  it('unlocks the next level permanently after a stretch task', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        checkins: { '2026-11-25': 40, '2026-11-26': 40 },
        completed: { '2026-11-25': ['l3_question'], '2026-11-26': ['l3_no'] },
        xp: 30, streak: 2, bestStreak: 2, lastCheckin: '2026-11-26', freezeWeek: null, stretchDone: [], unlockedLevel: 0,
      }),
    );
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as done' })[0]);
    go('plan');
    expect(screen.getByTestId('level-4')).toHaveAttribute('data-locked', 'true');
    go('today');
    const stretchCard = screen.getByText('Stretch task · next level').closest('article')!;
    fireEvent.click(stretchCard.querySelector('button')!);
    go('plan');
    expect(screen.getByTestId('level-4')).toHaveAttribute('data-locked', 'false');
    expect(screen.getByTestId('level-5')).toHaveAttribute('data-locked', 'true');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).unlockedLevel).toBe(4);
  });
});

describe('App level map with the larger pool', () => {
  it('previews 6 tasks for the current level and expands to all', () => {
    render(<App now={NOW} />);
    setBattery(60);
    fireEvent.click(screen.getByTestId('save-checkin'));
    go('plan');
    const list = () => screen.getByTestId('level-4-tasks').querySelectorAll('li');
    expect(list()).toHaveLength(6);
    fireEvent.click(screen.getByTestId('level-4-toggle'));
    expect(list()).toHaveLength(22); // 21 built-in + 1 community task
    expect(screen.getByTestId('level-4-toggle')).toHaveTextContent('Show fewer');
  });
});

describe('App task suggestions', () => {
  it('adds a valid task, shows it in the map and offers the GitHub link', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    go('community');
    fireEvent.change(screen.getByTestId('suggest-text'), { target: { value: 'Ask a colleague how their weekend was.' } });
    fireEvent.click(screen.getByTestId('suggest-add'));

    expect(screen.getByTestId('suggest-added')).toHaveTextContent('Added to your L3 tasks.');
    expect(screen.getByTestId('suggest-github').getAttribute('href')).toContain('/issues/new?template=task_suggestion.yml');
    expect(screen.getByTestId('suggest-mine')).toHaveTextContent('Ask a colleague how their weekend was.');
    go('plan');
    expect(screen.getByTestId('level-3-tasks')).toHaveTextContent('Ask a colleague how their weekend was.');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).customTasks).toHaveLength(1);
  });

  it('shows a clear error and adds nothing for an invalid task', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    go('community');
    fireEvent.change(screen.getByTestId('suggest-text'), { target: { value: 'Go to www.spam.example now' } });
    fireEvent.click(screen.getByTestId('suggest-add'));
    expect(screen.getByTestId('suggest-error')).toHaveTextContent('Links aren’t allowed');
    expect(screen.queryByTestId('suggest-mine')).not.toBeInTheDocument();
  });

  it('is not offered in the support phase', () => {
    render(<App now={NOW} />);
    setBattery(5);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.queryByTestId('suggest-task')).not.toBeInTheDocument();
  });
});

describe('App task layers, board, growth and data', () => {
  const checkIn = (value: number) => {
    render(<App now={NOW} />);
    setBattery(value);
    fireEvent.click(screen.getByTestId('save-checkin'));
  };

  it('shows the task of the week (double XP) and the level task', () => {
    checkIn(40);
    expect(screen.getByTestId('weekly-card')).toHaveTextContent('Task of the week');
    expect(screen.getByTestId('weekly-card')).toHaveTextContent(/\+(30|40) XP/);
    expect(screen.getByTestId('level-task-card')).toHaveTextContent('Speak up three times in one meeting, class or group.');
    expect(screen.getByTestId('level-task-card')).toHaveTextContent('+100 XP');
  });

  it('cancels and restores a task, and the board shows it colour-coded', async () => {
    checkIn(40);
    const card = () => screen.getByText('Recharge step').closest('article')!;
    fireEvent.click(card().querySelector('[data-testid^="cancel-"]')!);
    expect(card()).toHaveAttribute('data-status', 'cancelled');
    expect(card()).toHaveTextContent('Cancelled: no XP, no penalty.');
    go('progress');
    const list = screen.getByTestId('board-list');
    expect(list.querySelectorAll('[data-status="cancelled"]')).toHaveLength(1);
    expect(screen.getByTestId('count-cancelled')).toHaveTextContent('1');

    go('today');
    fireEvent.click(card().querySelector('[data-testid^="cancel-"]')!);
    expect(card()).toHaveAttribute('data-status', 'todo');
    go('progress');
    expect(screen.getByTestId('count-cancelled')).toHaveTextContent('0');
  });

  it('filters the board by status', () => {
    checkIn(40);
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as done' })[0]);
    go('progress');
    expect(screen.getByTestId('count-done')).toHaveTextContent('1');
    fireEvent.click(screen.getByTestId('filter-status-todo'));
    const items = screen.getByTestId('board-list').querySelectorAll('li');
    expect([...items].every((li) => li.getAttribute('data-status') === 'done')).toBe(true);
    fireEvent.click(screen.getByTestId('filter-status-done'));
    expect(screen.getByTestId('board-empty')).toBeInTheDocument();
  });

  it('shows the growth panel with day, status and the strategy infographic', () => {
    checkIn(40);
    go('progress');
    expect(screen.getByTestId('growth-day')).toHaveTextContent('Day 1 of 14');
    expect(screen.getByTestId('growth-status')).toHaveAttribute('data-status', 'ahead');
    expect(screen.getByTestId('growth-strategy')).toHaveTextContent('L2 · Shell');
    expect(screen.getByTestId('growth-strategy')).toHaveTextContent('14 days · +15 pts · 1.07 pts/day');
  });

  it('hides board and growth in the support phase', () => {
    checkIn(8);
    expect(screen.queryByTestId('weekly-card')).not.toBeInTheDocument();
    go('progress');
    expect(screen.getByTestId('locked-support')).toBeInTheDocument();
    expect(screen.queryByTestId('task-board')).not.toBeInTheDocument();
    expect(screen.queryByTestId('growth-panel')).not.toBeInTheDocument();
    go('data');
    expect(screen.getByTestId('data-panel')).toBeInTheDocument();
  });

  it('imports a JSON backup after confirmation', async () => {
    const { toJson } = await import('./export/formats');
    const { applyCheckin, createInitialState } = await import('./domain/progress');
    const backup = toJson({ ...applyCheckin(createInitialState(), '2026-11-27', 77), xp: 999 });
    render(<App now={NOW} />);
    go('data');
    const file = new File([backup], 'backup.json', { type: 'application/json' });
    await act(async () => {
      fireEvent.change(screen.getByTestId('import-input'), { target: { files: [file] } });
    });
    await screen.findByTestId('import-confirm');
    fireEvent.click(screen.getByTestId('import-yes'));
    expect(screen.getByTestId('data-message')).toHaveTextContent('Imported');
    go('progress');
    expect(screen.getByTestId('stat-xp')).toHaveTextContent('999');
  });

  it('shows a clear error for a broken file', async () => {
    render(<App now={NOW} />);
    go('data');
    const file = new File(['not a backup'], 'x.sbctdz');
    await act(async () => {
      fireEvent.change(screen.getByTestId('import-input'), { target: { files: [file] } });
    });
    expect(await screen.findByTestId('data-message')).toHaveTextContent('isn’t a Social Battery Challenge backup');
  });

  it('weekly self-test suggests a value and only moves the slider', () => {
    render(<App now={NOW} />);
    const submit = screen.getByTestId('selftest-submit');
    expect(submit).toBeDisabled();
    for (const q of ['energy', 'reach_out', 'speak_up', 'be_seen', 'recover']) {
      fireEvent.click(screen.getByTestId(`selftest-q-${q}`).querySelectorAll('input')[2]);
    }
    fireEvent.click(submit);
    expect(screen.getByTestId('selftest-result')).toHaveTextContent('Suggested battery: 55%');
    fireEvent.click(screen.getByTestId('selftest-use'));
    expect(screen.getByTestId('battery-slider')).toHaveValue('55');
    // Nothing is checked in until the person saves.
    expect(screen.getByTestId('task-locked')).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(stored.selfTests['2026-11-23'].suggested).toBe(55);
    expect(stored.checkins).toEqual({});
  });

  it('hides the self-test in support mode', () => {
    render(<App now={NOW} />);
    setBattery(8);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.queryByTestId('self-test')).not.toBeInTheDocument();
  });
});

describe('App shell', () => {
  it('opens the mega menu, navigates and closes it', () => {
    render(<App now={NOW} />);
    fireEvent.click(screen.getByTestId('menu-toggle'));
    const menu = screen.getByTestId('mega-menu');
    expect(menu).toHaveTextContent('Your challenge');
    expect(menu).toHaveTextContent('Help');
    fireEvent.click(screen.getByTestId('menu-faq'));
    expect(screen.queryByTestId('mega-menu')).not.toBeInTheDocument();
    expect(screen.getByTestId('faq-page')).toBeInTheDocument();
    expect(window.location.hash).toBe('#/faq');
  });

  it('closes the menu with Escape', () => {
    render(<App now={NOW} />);
    fireEvent.click(screen.getByTestId('bnav-more'));
    expect(screen.getByTestId('mega-menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('mega-menu')).not.toBeInTheDocument();
  });

  it('opens a page from the URL hash', () => {
    window.history.replaceState(null, '', '/#/credits');
    render(<App now={NOW} />);
    expect(screen.getByTestId('credits-maker')).toHaveTextContent('Hüseyin Bayer');
  });

  it('shows the guide and contact details in the footer', () => {
    render(<App now={NOW} />);
    go('guide');
    expect(screen.getByTestId('guide-page').querySelectorAll('ol > li')).toHaveLength(8);
    expect(screen.getByTestId('contact-email')).toHaveAttribute('href', 'mailto:izmgamestudios@gmail.com');
    expect(screen.getByTestId('contact-phone')).toHaveAttribute('href', 'tel:+905417709205');
    expect(screen.getByTestId('contact-linkedin')).toHaveAttribute('href', 'https://www.linkedin.com/in/huseyin-bayer-izmgamestudios');
  });

  it('asks for a check-in before Plan', () => {
    render(<App now={NOW} />);
    go('plan');
    expect(screen.getByTestId('locked-checkin')).toBeInTheDocument();
  });

  it('loads sample data from the demo page, confirming before overwrite', () => {
    render(<App now={NOW} />);
    setBattery(70);
    fireEvent.click(screen.getByTestId('save-checkin'));
    go('demo');
    expect(screen.getByTestId('demo-open')).toHaveAttribute('href', 'https://izmgamestudios.github.io/social-battery-challenge/');
    fireEvent.click(screen.getByTestId('demo-load'));
    fireEvent.click(screen.getByTestId('demo-confirm'));
    expect(screen.getByTestId('demo-loaded')).toBeInTheDocument();
    go('progress');
    expect(Number(screen.getByTestId('stat-xp').textContent)).toBeGreaterThan(50);
    expect(screen.getByTestId('board-list').querySelectorAll('[data-status="cancelled"]').length).toBeGreaterThan(0);
  });

  it('shows FAQ and credits in Turkish', async () => {
    render(<App now={NOW} />);
    await act(async () => { await i18n.changeLanguage('tr'); });
    go('faq');
    expect(screen.getByTestId('page-title')).toHaveTextContent('Sık sorulan sorular');
    expect(screen.getAllByTestId('faq-item')).toHaveLength(10);
  });
});

describe('App community tasks', () => {
  it('shows the community pick with a credit, in English and Turkish', async () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    const card = screen.getByTestId('pick-card');
    expect(card).toHaveTextContent('Community pick of the week');
    const credit = card.querySelector('[data-testid="task-credit"]')!;
    expect(credit).toHaveTextContent('Suggested by @izmgamestudios');
    expect(credit).toHaveAttribute('href', 'https://github.com/izmgamestudios');
    await act(async () => { await i18n.changeLanguage('tr'); });
    expect(screen.getByTestId('pick-card')).toHaveTextContent('Topluluğun haftalık seçimi');
    expect(screen.getByTestId('pick-card')).toHaveTextContent('Öneren: @izmgamestudios');
  });

  it('credits community tasks in the level map', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    go('plan');
    const list = screen.getByTestId('level-3-tasks');
    expect(list).toHaveTextContent('Ask someone to recommend a book, film or song, then try it.');
    expect(list.querySelector('[data-testid="task-credit"]')).toHaveTextContent('@izmgamestudios');
  });

  it('records the pick on the board and hides it in support mode', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    fireEvent.click(screen.getByTestId('pick-card').querySelector('button')!);
    go('progress');
    expect(screen.getByTestId('board-list').querySelector('[data-kind="pick"][data-status="done"]')).not.toBeNull();
    go('today');
    setBattery(10);
    fireEvent.click(screen.getByTestId('save-checkin'));
    expect(screen.queryByTestId('pick-card')).not.toBeInTheDocument();
  });
});

describe('App 4-week trend', () => {
  it('summarizes sample data in words and offers a table', async () => {
    render(<App now={NOW} />);
    go('demo');
    fireEvent.click(screen.getByTestId('demo-load'));
    go('progress');
    const summary = screen.getByTestId('trend-summary');
    expect(summary).toHaveTextContent(/Your average battery went up \d+ points, from \d+% to \d+%\./);
    expect(summary).toHaveTextContent('21 check-ins');
    expect(screen.getByTestId('trend').querySelector('svg')).toHaveAttribute('role', 'img');
    expect(screen.getByTestId('trend-table').querySelectorAll('tbody tr')).toHaveLength(28);
    await act(async () => { await i18n.changeLanguage('tr'); });
    expect(screen.getByTestId('trend-summary')).toHaveTextContent(/Ortalama pilin \d+ puan arttı/);
  });

  it('explains a period without enough data', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    go('progress');
    expect(screen.getByTestId('trend-summary')).toHaveTextContent('Not enough check-ins yet to compare the two halves. 1 check-in,');
  });
});
