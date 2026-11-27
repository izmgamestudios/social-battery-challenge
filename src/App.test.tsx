// src/App.test.tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';
import i18n from './i18n';
import { STORAGE_KEY } from './domain/storage';

const NOW = () => new Date(2026, 10, 27, 12, 0, 0);

const setBattery = (value: number) =>
  fireEvent.change(screen.getByTestId('battery-slider'), { target: { value: String(value) } });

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
    expect(screen.getByTestId('stat-streak')).toHaveTextContent('1 day');

    const buttons = screen.getAllByRole('button', { name: 'Mark as done' });
    fireEvent.click(buttons[1]); // recharge step: 5 XP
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
    fireEvent.click(screen.getByTestId('reset'));
    expect(screen.queryByTestId('task-locked')).not.toBeInTheDocument();
    expect(screen.getByTestId('reset')).toHaveTextContent('Tap again');
    fireEvent.click(screen.getByTestId('reset'));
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
    expect(screen.getByTestId('level-4')).toHaveAttribute('data-locked', 'true');
    const stretchCard = screen.getByText('Stretch task · next level').closest('article')!;
    fireEvent.click(stretchCard.querySelector('button')!);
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
    const list = () => screen.getByTestId('level-4-tasks').querySelectorAll('li');
    expect(list()).toHaveLength(6);
    fireEvent.click(screen.getByTestId('level-4-toggle'));
    expect(list()).toHaveLength(21);
    expect(screen.getByTestId('level-4-toggle')).toHaveTextContent('Show fewer');
  });
});

describe('App task suggestions', () => {
  it('adds a valid task, shows it in the map and offers the GitHub link', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
    fireEvent.change(screen.getByTestId('suggest-text'), { target: { value: 'Ask a colleague how their weekend was.' } });
    fireEvent.click(screen.getByTestId('suggest-add'));

    expect(screen.getByTestId('suggest-added')).toHaveTextContent('Added to your L3 tasks.');
    expect(screen.getByTestId('suggest-github').getAttribute('href')).toContain('/issues/new?template=task_suggestion.yml');
    expect(screen.getByTestId('suggest-mine')).toHaveTextContent('Ask a colleague how their weekend was.');
    expect(screen.getByTestId('level-3-tasks')).toHaveTextContent('Ask a colleague how their weekend was.');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).customTasks).toHaveLength(1);
  });

  it('shows a clear error and adds nothing for an invalid task', () => {
    render(<App now={NOW} />);
    setBattery(40);
    fireEvent.click(screen.getByTestId('save-checkin'));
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
