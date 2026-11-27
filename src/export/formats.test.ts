// src/export/formats.test.ts
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { addCustomTask, applyCheckin, completeTask, createInitialState, recordAssigned, toggleCancel } from '../domain/progress';
import { syncToday } from '../domain/today';
import { csvCell, escapeXml, ImportFailure, importText, toCsv, toDocx, toHtml, toJson, toMarkdown, toSbctdz, toTxt, toXlsx } from './formats';
import { buildPdfFromJpegs } from './pdf';
import { buildReport, type Translate } from './report';
import { crc32, createZip } from './zip';

const TODAY = '2026-11-27';
const t = i18n.t.bind(i18n) as unknown as Translate;

const sample = () => {
  let s = createInitialState();
  s = applyCheckin(s, '2026-11-26', 38);
  s = recordAssigned(s, '2026-11-26', [{ kind: 'daily', id: 'l3_no' }, { kind: 'recharge', id: 'r_walk' }]);
  s = completeTask(s, '2026-11-26', 'l3_no');
  s = toggleCancel(s, '2026-11-26', 'r_walk');
  s = applyCheckin(s, TODAY, 42);
  s = addCustomTask(s, { id: 'c_abc', text: '=HYPERLINK("x") <b>Şükrü’ye</b> “selam” ver', level: 3, type: 'contact', createdAt: TODAY });
  s = recordAssigned(s, '2026-11-26', [{ kind: 'stretch', id: 'c_abc' }]);
  return { ...syncToday(s, TODAY), savedAt: 123 };
};

/** Reads names and contents back from a stored (uncompressed) ZIP. */
const unzip = (zip: Uint8Array): Map<string, string> => {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const files = new Map<string, string>();
  let pos = 0;
  while (view.getUint32(pos, true) === 0x04034b50) {
    const crc = view.getUint32(pos + 14, true);
    const size = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const name = new TextDecoder().decode(zip.subarray(pos + 30, pos + 30 + nameLen));
    const data = zip.subarray(pos + 30 + nameLen, pos + 30 + nameLen + size);
    expect(crc32(data)).toBe(crc);
    files.set(name, new TextDecoder().decode(data));
    pos += 30 + nameLen + size;
  }
  return files;
};

describe('.sbctdz and JSON (full backups)', () => {
  it('round-trips through .sbctdz with a header and checksum', async () => {
    const s = sample();
    const file = await toSbctdz(s, new Date('2026-11-27T10:00:00Z'));
    const [magic, header] = file.split('\n');
    expect(magic).toBe('SBCTDZ/1');
    expect(JSON.parse(header)).toMatchObject({ app: 'social-battery-challenge', version: 1, exportedAt: '2026-11-27T10:00:00.000Z' });
    expect(await importText(file)).toEqual(s);
  });

  it('rejects a tampered .sbctdz', async () => {
    const file = await toSbctdz(sample());
    const lines = file.split('\n');
    const header = JSON.parse(lines[1]);
    header.sha256 = '0'.repeat(64);
    await expect(importText([lines[0], JSON.stringify(header), lines[2]].join('\n'))).rejects.toMatchObject({ code: 'checksum' });
    await expect(importText([lines[0], lines[1], 'zAAAA'].join('\n'))).rejects.toBeInstanceOf(ImportFailure);
  });

  it('round-trips through JSON and also accepts a bare state', async () => {
    const s = sample();
    expect(await importText(toJson(s))).toEqual(s);
    expect(await importText(JSON.stringify(s))).toEqual(s);
  });

  it('rejects other apps, junk and empty files', async () => {
    await expect(importText(JSON.stringify({ app: 'other', state: sample() }))).rejects.toMatchObject({ code: 'app' });
    await expect(importText('hello')).rejects.toMatchObject({ code: 'format' });
    await expect(importText('  ')).rejects.toMatchObject({ code: 'empty' });
  });

  it('sanitises imported data through the normal validator', async () => {
    const bad = { ...sample(), xp: -5, checkins: { 'not-a-date': 50, '2026-11-27': 500 } };
    const s = await importText(JSON.stringify(bad));
    expect(s.xp).toBe(0);
    expect(s.checkins).toEqual({ '2026-11-27': 100 });
  });
});

describe('report formats', () => {
  const report = () => buildReport(sample(), t, 'en', TODAY, new Date('2026-11-27T10:00:00Z'));

  it('builds one row per task with translated status', () => {
    const r = report();
    const statuses = r.tasks.map((x) => x.status).sort();
    expect(statuses).toEqual(expect.arrayContaining(['Done', 'Cancelled', 'To do']));
    expect(r.checkins).toEqual([
      ['2026-11-26', 38, 'L3 · Quiet Observer'],
      ['2026-11-27', 42, 'L3 · Quiet Observer'],
    ]);
  });

  it('CSV has a BOM, quotes special characters and defuses formulas', () => {
    const csv = toCsv(report());
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  });

  it('HTML escapes user text', () => {
    const r = report();
    r.tasks.push({ date: TODAY, kind: 'Day', task: '<script>alert(1)</script>', level: 'L3', type: 'Voice', status: 'To do', xp: 1 });
    const html = toHtml(r);
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;');
  });

  it('Markdown escapes table pipes, TXT lists everything', () => {
    const r = report();
    r.tasks.push({ date: TODAY, kind: 'Day', task: 'a | b', level: 'L3', type: 'Voice', status: 'To do', xp: 1 });
    expect(toMarkdown(r)).toContain('a \\| b');
    expect(toTxt(r)).toContain('CHECK-INS');
    expect(toTxt(r)).toContain('2026-11-27   42%  L3 · Quiet Observer');
  });

  it('XLSX is a valid zip with three sheets and escaped XML', () => {
    const files = unzip(toXlsx(report()));
    expect([...files.keys()]).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/styles.xml',
      'xl/worksheets/sheet1.xml',
      'xl/worksheets/sheet2.xml',
      'xl/worksheets/sheet3.xml',
    ]);
    const sheet3 = files.get('xl/worksheets/sheet3.xml')!;
    expect(sheet3).toContain('&lt;b&gt;Şükrü’ye&lt;/b&gt;');
    expect(sheet3).not.toContain('<b>');
  });

  it('DOCX is a valid zip with a document body', () => {
    const files = unzip(toDocx(report()));
    expect(files.has('word/document.xml')).toBe(true);
    expect(files.get('word/document.xml')).toContain('Social Battery Challenge');
  });

  it('drops characters XML forbids', () => {
    expect(escapeXml('a\u0001b<')).toBe('ab&lt;');
  });
});

describe('zip and pdf builders', () => {
  it('computes the standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('123456789')).toString(16)).toBe('cbf43926');
  });

  it('writes a central directory that points at every entry', () => {
    const zip = createZip([{ name: 'a.txt', data: 'hello' }, { name: 'ş/b.txt', data: 'world' }]);
    const view = new DataView(zip.buffer);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    expect(unzip(zip).get('ş/b.txt')).toBe('world');
  });

  it('builds a PDF whose xref offsets point at each object', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = buildPdfFromJpegs([
      { jpeg: fakeJpeg, widthPx: 10, heightPx: 14 },
      { jpeg: fakeJpeg, widthPx: 10, heightPx: 14 },
    ]);
    const text = new TextDecoder('latin1').decode(pdf);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/Count 2');
    const xrefAt = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(xrefAt, xrefAt + 4)).toBe('xref');
    const offsets = text.slice(xrefAt).split('\n').slice(3, 10).map((l) => Number(l.slice(0, 10)));
    offsets.forEach((off, i) => expect(text.slice(off, off + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
  });
});
