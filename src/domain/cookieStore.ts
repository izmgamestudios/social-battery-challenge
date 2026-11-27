// src/domain/cookieStore.ts
//
// Progress lives in first-party cookies, no database. A cookie holds ~4 KB and
// is sent with every request to the site, so the state is compressed
// (deflate-raw when the browser supports it), base64url-encoded and split into
// a few chunks. A hard budget keeps request headers small; when the data
// outgrows it, the caller keeps using local storage and asks for an export.

export const COOKIE_NAME = 'sbc';
export const CHUNK_SIZE = 3800;
/**
 * Browsers send all cookies in ONE `Cookie` header, and many servers reject
 * headers over 8 KB. 2 × 3.8 KB keeps the whole header safely under that.
 */
export const MAX_CHUNKS = 2;
/** 400 days: the longest lifetime current browsers accept. */
export const MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

export interface CookieJar {
  read(): string;
  write(cookie: string): void;
  secure: boolean;
}

export const documentJar = (): CookieJar | null => {
  try {
    if (typeof document === 'undefined') return null;
    // Reading throws in some sandboxed frames; that means cookies are unavailable.
    void document.cookie;
    return {
      read: () => document.cookie,
      write: (c) => {
        document.cookie = c;
      },
      secure: typeof location !== 'undefined' && location.protocol === 'https:',
    };
  } catch {
    return null;
  }
};

const toBase64Url = (bytes: Uint8Array): string => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (text: string): Uint8Array => {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
};

const pipe = async (bytes: Uint8Array, transform: CompressionStream | DecompressionStream): Promise<Uint8Array> => {
  // Build the source stream directly: Blob.stream() is missing in some environments.
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  const reader = source.pipeThrough(transform as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    total += value.length;
  }
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
};

const canCompress = (): boolean => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

/** `z` + deflate-raw + base64url, or `r` + base64url when compression isn't available. */
export const encodePayload = async (text: string): Promise<string> => {
  const bytes = new TextEncoder().encode(text);
  if (canCompress()) {
    try {
      return `z${toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
    } catch {
      // fall through to the uncompressed form
    }
  }
  return `r${toBase64Url(bytes)}`;
};

export const decodePayload = async (payload: string): Promise<string> => {
  const kind = payload[0];
  const bytes = fromBase64Url(payload.slice(1));
  if (kind === 'r') return new TextDecoder().decode(bytes);
  if (kind === 'z') return new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw')));
  throw new Error('Unknown payload encoding');
};

const parseJar = (jar: CookieJar): Map<string, string> => {
  const map = new Map<string, string>();
  for (const part of jar.read().split(';')) {
    const i = part.indexOf('=');
    if (i <= 0) continue;
    map.set(part.slice(0, i).trim(), part.slice(i + 1).trim());
  }
  return map;
};

const cookie = (jar: CookieJar, name: string, value: string, maxAge: number) =>
  `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${jar.secure ? '; Secure' : ''}`;

export type CookieWriteResult = 'saved' | 'too_large' | 'unavailable';

export const writeChunks = (jar: CookieJar, payload: string, name = COOKIE_NAME): CookieWriteResult => {
  const chunks = Math.ceil(payload.length / CHUNK_SIZE);
  if (chunks > MAX_CHUNKS) return 'too_large';
  const existing = parseJar(jar);
  const previous = Number(existing.get(`${name}_n`) ?? 0);
  try {
    for (let i = 0; i < chunks; i += 1) jar.write(cookie(jar, `${name}_${i}`, payload.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE), MAX_AGE_SECONDS));
    for (let i = chunks; i < previous; i += 1) jar.write(cookie(jar, `${name}_${i}`, '', 0));
    jar.write(cookie(jar, `${name}_n`, String(chunks), MAX_AGE_SECONDS));
  } catch {
    return 'unavailable';
  }
  // Browsers can silently drop cookies (blocked, full); read back to be sure.
  return readChunks(jar, name) === payload ? 'saved' : 'unavailable';
};

export const readChunks = (jar: CookieJar, name = COOKIE_NAME): string | null => {
  const map = parseJar(jar);
  const n = Number(map.get(`${name}_n`));
  if (!Number.isInteger(n) || n <= 0 || n > MAX_CHUNKS) return null;
  let out = '';
  for (let i = 0; i < n; i += 1) {
    const part = map.get(`${name}_${i}`);
    if (part === undefined) return null;
    out += part;
  }
  return out;
};

export const clearChunks = (jar: CookieJar, name = COOKIE_NAME): void => {
  const n = Number(parseJar(jar).get(`${name}_n`) ?? 0);
  for (let i = 0; i < Math.max(n, MAX_CHUNKS); i += 1) jar.write(cookie(jar, `${name}_${i}`, '', 0));
  jar.write(cookie(jar, `${name}_n`, '', 0));
};
