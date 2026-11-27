// src/domain/cookieStore.test.ts
import { describe, expect, it } from 'vitest';
import { CHUNK_SIZE, clearChunks, decodePayload, encodePayload, MAX_CHUNKS, readChunks, writeChunks, type CookieJar } from './cookieStore';
import { loadFromCookies, persist, pickNewer } from './persistence';
import { applyCheckin, createInitialState } from './progress';

/** In-memory jar that behaves like document.cookie (set one, read all; Max-Age=0 deletes). */
const memoryJar = (): CookieJar & { size: () => number } => {
  const store = new Map<string, string>();
  return {
    secure: true,
    read: () => [...store].map(([k, v]) => `${k}=${v}`).join('; '),
    write: (c) => {
      const [pair, ...attrs] = c.split(';');
      const i = pair.indexOf('=');
      const name = pair.slice(0, i).trim();
      if (attrs.some((a) => a.trim() === 'Max-Age=0')) store.delete(name);
      else store.set(name, pair.slice(i + 1));
    },
    size: () => store.size,
  };
};

describe('cookie store', () => {
  it('round-trips text through compression and base64url (including Turkish)', async () => {
    const text = JSON.stringify({ note: 'Sosyal pil: şğıİçöü '.repeat(50) });
    const payload = await encodePayload(text);
    expect(payload).toMatch(/^[zr][A-Za-z0-9_-]+$/);
    expect(await decodePayload(payload)).toBe(text);
  });

  it('compresses repetitive state well below its JSON size', async () => {
    let s = createInitialState();
    for (let i = 1; i <= 28; i += 1) s = applyCheckin(s, `2026-02-${String(i).padStart(2, '0')}`, 40);
    const json = JSON.stringify(s);
    expect((await encodePayload(json)).length).toBeLessThan(json.length);
  });

  it('splits into chunks, cleans up old chunks and reads back', () => {
    const jar = memoryJar();
    const big = 'a'.repeat(CHUNK_SIZE + 10);
    expect(writeChunks(jar, big)).toBe('saved');
    expect(jar.size()).toBe(3); // 2 chunks + count
    expect(readChunks(jar)).toBe(big);
    expect(writeChunks(jar, 'small')).toBe('saved');
    expect(jar.size()).toBe(2);
    expect(readChunks(jar)).toBe('small');
    clearChunks(jar);
    expect(jar.size()).toBe(0);
    expect(readChunks(jar)).toBeNull();
  });

  it('refuses data over the cookie budget instead of writing a huge header', () => {
    const jar = memoryJar();
    expect(writeChunks(jar, 'x'.repeat(CHUNK_SIZE * MAX_CHUNKS + 1))).toBe('too_large');
    expect(jar.size()).toBe(0);
  });

  it('reports unavailable when the browser drops cookies', () => {
    const blocked: CookieJar = { secure: false, read: () => '', write: () => undefined };
    expect(writeChunks(blocked, 'data')).toBe('unavailable');
  });
});

describe('persistence', () => {
  it('saves to cookies and loads back', async () => {
    const jar = memoryJar();
    const s = { ...applyCheckin(createInitialState(), '2026-11-27', 42), savedAt: 5 };
    expect(await persist(s, jar)).toEqual({ target: 'cookie', tooLarge: false });
    expect(await loadFromCookies(jar)).toEqual(s);
  });

  it('falls back to local storage when cookies are unavailable', async () => {
    const s = applyCheckin(createInitialState(), '2026-11-27', 42);
    expect(await persist(s, null)).toEqual({ target: 'local', tooLarge: false });
  });

  it('picks the newer copy by savedAt', () => {
    const a = { ...createInitialState(), savedAt: 10 };
    const b = { ...createInitialState(), savedAt: 20, xp: 5 };
    expect(pickNewer(a, b)).toBe(b);
    expect(pickNewer(b, a)).toBe(b);
    expect(pickNewer(a, null)).toBe(a);
  });

  it('ignores tampered cookie data', async () => {
    const jar = memoryJar();
    jar.write('sbc_n=1; Path=/');
    jar.write('sbc_0=zNOT-VALID; Path=/');
    expect(await loadFromCookies(jar)).toBeNull();
  });
});
