// src/components/BatteryGauge.tsx
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { getLevel } from '../domain/levels';

interface Props {
  value: number;
}

const R = 70;
const C = 2 * Math.PI * R;

export function BatteryGauge({ value }: Props) {
  const { t } = useTranslation();
  const level = getLevel(value);
  const name = t(`levels.l${level.id}`);

  return (
    <div className="flex flex-col items-center" data-testid="battery-gauge">
      <svg viewBox="0 0 180 180" className="h-44 w-44" role="img" aria-label={`${t('battery.value', { value })} · ${name}`}>
        <circle cx="90" cy="90" r={R} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="14" />
        <circle
          cx="90"
          cy="90"
          r={R}
          fill="none"
          stroke={level.color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - value / 100)}
          transform="rotate(-90 90 90)"
          style={{ transition: 'stroke-dashoffset 300ms ease, stroke 300ms ease' }}
        />
        <text x="90" y="100" textAnchor="middle" fontSize="34" fontWeight="700" fill="currentColor">
          {t('battery.value', { value })}
        </text>
      </svg>
      <p className="mt-1 font-semibold text-[var(--level-text)] dark:text-[var(--level-color)]" style={{ '--level-text': level.text, '--level-color': level.color } as CSSProperties} data-testid="level-label">
        {t('battery.level', { id: level.id, name })}
      </p>
      <p className="mt-1 max-w-sm text-center text-sm text-slate-600 dark:text-slate-300">{t(`levelDesc.l${level.id}`)}</p>
    </div>
  );
}
