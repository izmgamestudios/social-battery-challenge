// src/test/setup.ts
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import i18n from '../i18n';

beforeEach(async () => {
  localStorage.clear();
  // Routing reads the hash on mount; every test starts on Today.
  window.history.replaceState(null, '', '/');
  // Progress is also stored in cookies; jsdom keeps them between tests in a file.
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0]?.trim();
    if (name) document.cookie = `${name}=; Path=/; Max-Age=0`;
  }
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
});
