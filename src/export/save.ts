// src/export/save.ts
//
// Saving a generated file. Inside Claude the page runs in a sandbox that blocks
// normal downloads, so it uses the platform's `downloads` capability when it is
// there; everywhere else (GitHub Pages, your own server, a local file) it uses
// a normal download link.

interface DownloadsApi {
  save(request: { filename: string; data: string | Blob | ArrayBuffer | ArrayBufferView }): Promise<{ status: string }>;
}

interface ClaudeGlobal {
  use(name: string): Promise<unknown>;
}

let downloadsPromise: Promise<DownloadsApi | null> | null = null;

/** Resolves the Claude downloads capability once; null outside Claude. */
export const getDownloads = (): Promise<DownloadsApi | null> => {
  if (!downloadsPromise) {
    const claude = (globalThis as { claude?: ClaudeGlobal }).claude;
    downloadsPromise =
      claude && typeof claude.use === 'function'
        ? Promise.race([
            claude.use('downloads').then((d) => (d as DownloadsApi | null) ?? null),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 10_000)),
          ]).catch(() => null)
        : Promise.resolve(null);
  }
  return downloadsPromise;
};

/** Extensions Claude's downloads capability accepts. `.sbctdz` is not one of them. */
export const CLAUDE_ALLOWED = new Set(['txt', 'json', 'md', 'csv', 'html', 'pdf', 'docx', 'xlsx']);

export type SaveOutcome = 'saved' | 'declined' | 'unsupported' | 'failed';

const MIME: Record<string, string> = {
  sbctdz: 'application/x-sbctdz',
  json: 'application/json',
  csv: 'text/csv;charset=utf-8',
  md: 'text/markdown;charset=utf-8',
  txt: 'text/plain;charset=utf-8',
  html: 'text/html;charset=utf-8',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export const saveFile = async (filename: string, data: string | Uint8Array): Promise<SaveOutcome> => {
  const ext = filename.split('.').pop() ?? '';
  const blob = new Blob([data as BlobPart], { type: MIME[ext] ?? 'application/octet-stream' });
  const downloads = await getDownloads();

  if (downloads) {
    if (!CLAUDE_ALLOWED.has(ext)) return 'unsupported';
    try {
      await downloads.save({ filename, data: blob });
      return 'saved';
    } catch (err) {
      const code = (err as { code?: string }).code;
      return code === 'declined' ? 'declined' : code === 'rejected_extension' ? 'unsupported' : 'failed';
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'saved';
  } catch {
    return 'failed';
  }
};
