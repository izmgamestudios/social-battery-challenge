// src/domain/crisisResources.ts
import type { AppLanguage } from '../i18n';

export interface CrisisResources {
  emergencyNumber: string | null;
  professionalUrl: string | null;
  directoryUrl: string;
}

const DIRECTORY_URL = 'https://findahelpline.com';

const RESOURCES: Record<AppLanguage, CrisisResources> = {
  tr: {
    emergencyNumber: '112',
    professionalUrl: 'https://www.mhrs.gov.tr',
    directoryUrl: DIRECTORY_URL,
  },
  en: {
    // English speakers are everywhere: no single number is correct, so we point to the
    // verified global directory and tell people to use their local emergency number.
    emergencyNumber: null,
    professionalUrl: null,
    directoryUrl: DIRECTORY_URL,
  },
};

export const getCrisisResources = (lng: AppLanguage): CrisisResources => RESOURCES[lng];
