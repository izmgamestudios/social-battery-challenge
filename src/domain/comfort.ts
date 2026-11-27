// src/domain/comfort.ts
import type { LevelId } from './levels';

export interface ComfortSource {
  /** Short citation shown to the user. */
  label: string;
  /** Open-access full text. */
  url: string;
}

export interface ComfortStep {
  /** Also the i18n key suffix: `comfort.steps.<id>`. */
  id: string;
  minutes: number;
  /** Lowest-effort steps are offered at L0; L1 gets the whole kit. */
  levels: readonly LevelId[];
  source: ComfortSource;
}

/**
 * Small, low-effort steps for L0–L1 with peer-reviewed, open-access evidence
 * for lower stress or better mood. They sit BELOW the crisis resources and
 * never replace them. No XP, no streaks: nothing here can be "failed".
 */
export const COMFORT_STEPS: readonly ComfortStep[] = [
  {
    id: 'breath',
    minutes: 5,
    levels: [0, 1],
    source: { label: 'Balban et al., Cell Reports Medicine 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/' },
  },
  {
    id: 'touch',
    minutes: 1,
    levels: [0, 1],
    source: { label: 'Dreisoerner et al., Compr. Psychoneuroendocrinology 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9216399/' },
  },
  {
    id: 'music',
    minutes: 4,
    levels: [0, 1],
    source: { label: 'de Witte et al., Health Psychology Review 2020', url: 'https://doi.org/10.1080/17437199.2019.1627897' },
  },
  {
    id: 'move',
    minutes: 10,
    levels: [1],
    source: { label: 'Noetel et al., BMJ 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10870815/' },
  },
  {
    id: 'nature',
    minutes: 20,
    levels: [1],
    source: { label: 'Hunter et al., Frontiers in Psychology 2019', url: 'https://doi.org/10.3389/fpsyg.2019.00722' },
  },
  {
    id: 'pet',
    minutes: 10,
    levels: [1],
    source: { label: 'Pendry & Vandagriff, AERA Open 2019', url: 'https://doi.org/10.1177/2332858419852592' },
  },
  {
    id: 'draw',
    minutes: 15,
    levels: [1],
    source: { label: 'Kaimal et al., Art Therapy 2016', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5004743/' },
  },
  {
    id: 'shower',
    minutes: 10,
    levels: [1],
    source: { label: 'Naumann et al., BMC Psychiatry 2020', url: 'https://doi.org/10.1186/s12888-020-02941-1' },
  },
];

export const getComfortSteps = (level: LevelId): ComfortStep[] =>
  COMFORT_STEPS.filter((s) => s.levels.includes(level));
