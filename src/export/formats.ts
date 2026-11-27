// src/export/formats.ts
import { decodePayload, encodePayload } from '../domain/cookieStore';
import type { ProgressState } from '../domain/progress';
import { parseState } from '../domain/storage';
import type { Report } from './report';
import { createZip } from './zip';

export const APP_ID = 'social-battery-challenge';
export const SBCTDZ_MAGIC = 'SBCTDZ/1';

export type ExportFormat = 'sbctdz' | 'json' | 'csv' | 'md' | 'txt' | 'html' | 'pdf' | 'docx' | 'xlsx';
export const EXPORT_FORMATS: readonly ExportFormat[] = ['sbctdz', 'json', 'csv', 'xlsx', 'pdf', 'docx', 'html', 'md', 'txt'];
/** Formats that carry the full state and can be imported back. */
export const IMPORTABLE: readonly ExportFormat[] = ['sbctdz', 'json'];

// ---------- helpers

const sha256Hex = async (text: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

export const escapeXml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
    // Characters XML 1.0 forbids would make Word/Excel refuse the file.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** CSV cell, also defusing spreadsheet formula injection (=, +, -, @ at the start). */
export const csvCell = (value: string | number): string => {
  let s = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const mdCell = (value: string | number) => String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');

// ---------- full-state formats (importable)

export const toSbctdz = async (state: ProgressState, now = new Date()): Promise<string> => {
  const json = JSON.stringify(state);
  const payload = await encodePayload(json);
  const header = {
    app: APP_ID,
    version: 1,
    exportedAt: now.toISOString(),
    encoding: payload[0] === 'z' ? 'deflate-raw+base64url' : 'base64url',
    sha256: await sha256Hex(json),
  };
  return `${SBCTDZ_MAGIC}\n${JSON.stringify(header)}\n${payload}\n`;
};

export const toJson = (state: ProgressState, now = new Date()): string =>
  `${JSON.stringify({ app: APP_ID, format: 'json', version: 1, exportedAt: now.toISOString(), state }, null, 2)}\n`;

export type ImportError = 'format' | 'checksum' | 'app' | 'empty';

export class ImportFailure extends Error {
  readonly code: ImportError;
  constructor(code: ImportError) {
    super(code);
    this.code = code;
  }
}

/** Reads a .sbctdz or .json export. Every value goes through the same validator as stored data. */
export const importText = async (text: string): Promise<ProgressState> => {
  const trimmed = text.replace(/^﻿/, '').trim();
  if (!trimmed) throw new ImportFailure('empty');

  if (trimmed.startsWith(SBCTDZ_MAGIC)) {
    const [, headerLine, payload] = trimmed.split('\n');
    let header: { app?: unknown; sha256?: unknown };
    try {
      header = JSON.parse(headerLine ?? '');
    } catch {
      throw new ImportFailure('format');
    }
    if (header.app !== APP_ID) throw new ImportFailure('app');
    let json: string;
    try {
      json = await decodePayload((payload ?? '').trim());
    } catch {
      throw new ImportFailure('format');
    }
    if (typeof header.sha256 !== 'string' || header.sha256 !== (await sha256Hex(json))) throw new ImportFailure('checksum');
    return parseState(JSON.parse(json));
  }

  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch {
    throw new ImportFailure('format');
  }
  if (typeof data === 'object' && data !== null && 'state' in data) {
    const wrapped = data as { app?: unknown; state: unknown };
    if (wrapped.app !== undefined && wrapped.app !== APP_ID) throw new ImportFailure('app');
    data = wrapped.state;
  }
  if (typeof data !== 'object' || data === null || (data as { version?: unknown }).version !== 1) throw new ImportFailure('format');
  return parseState(data);
};

// ---------- report formats (export only)

export const toCsv = (report: Report): string => {
  const lines = [report.taskHeaders.map(csvCell).join(',')];
  for (const r of report.tasks) lines.push([r.date, r.kind, r.task, r.level, r.type, r.status, r.xp].map(csvCell).join(','));
  // BOM so Excel opens Turkish characters correctly.
  return `﻿${lines.join('\r\n')}\r\n`;
};

export const toMarkdown = (report: Report): string => {
  const table = (headers: readonly string[], rows: ReadonlyArray<ReadonlyArray<string | number>>) =>
    [`| ${headers.map(mdCell).join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.map(mdCell).join(' | ')} |`)].join('\n');
  return [
    `# ${report.title}`,
    '',
    `_${report.generatedAt}_`,
    '',
    `## ${report.summaryTitle}`,
    '',
    table(['', ''], report.summary),
    '',
    `## ${report.checkinsTitle}`,
    '',
    table(report.checkinHeaders, report.checkins),
    '',
    `## ${report.tasksTitle}`,
    '',
    table(report.taskHeaders, report.tasks.map((r) => [r.date, r.kind, r.task, r.level, r.type, r.status, r.xp])),
    '',
    `> ${report.disclaimer}`,
    '',
  ].join('\n');
};

export const toTxt = (report: Report): string =>
  [
    report.title.toUpperCase(),
    report.generatedAt,
    '',
    report.summaryTitle.toUpperCase(),
    ...report.summary.map(([k, v]) => `  ${k}: ${v}`),
    '',
    report.checkinsTitle.toUpperCase(),
    ...report.checkins.map(([d, b, l]) => `  ${d}  ${String(b).padStart(3)}%  ${l}`),
    '',
    report.tasksTitle.toUpperCase(),
    ...report.tasks.map((r) => `  ${r.date}  [${r.status}]  ${r.kind}  ${r.level}  ${r.task}  (+${r.xp} XP)`),
    '',
    report.disclaimer,
    '',
  ].join('\n');

export const toHtml = (report: Report): string => {
  const rows = (cells: ReadonlyArray<string | number>, tag = 'td') => `<tr>${cells.map((c) => `<${tag}>${escapeHtml(String(c))}</${tag}>`).join('')}</tr>`;
  return `<!DOCTYPE html>
<html lang="${escapeHtml(report.language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(report.title)}</title>
<style>
body{font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem;color:#0f172a}
h1{font-size:1.8rem;margin:0}h2{margin-top:2rem;font-size:1.2rem}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{border-bottom:1px solid #e2e8f0;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#f8fafc}.meta{color:#64748b}.note{margin-top:2rem;color:#64748b;font-size:13px}
@media print{body{margin:0}}
</style>
</head>
<body>
<h1>${escapeHtml(report.title)}</h1>
<p class="meta">${escapeHtml(report.generatedAt)}</p>
<h2>${escapeHtml(report.summaryTitle)}</h2>
<table>${report.summary.map(([k, v]) => rows([k, v])).join('')}</table>
<h2>${escapeHtml(report.checkinsTitle)}</h2>
<table><thead>${rows(report.checkinHeaders, 'th')}</thead><tbody>${report.checkins.map((r) => rows(r)).join('')}</tbody></table>
<h2>${escapeHtml(report.tasksTitle)}</h2>
<table><thead>${rows(report.taskHeaders, 'th')}</thead><tbody>${report.tasks.map((r) => rows([r.date, r.kind, r.task, r.level, r.type, r.status, r.xp])).join('')}</tbody></table>
<p class="note">${escapeHtml(report.disclaimer)}</p>
</body>
</html>
`;
};

// ---------- Office Open XML

const colName = (i: number): string => {
  let n = i + 1;
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

const sheetXml = (rows: ReadonlyArray<ReadonlyArray<string | number>>): string => {
  const body = rows
    .map((row, r) => {
      const cells = row
        .map((v, c) => {
          const ref = `${colName(c)}${r + 1}`;
          const style = r === 0 ? ' s="1"' : '';
          return typeof v === 'number'
            ? `<c r="${ref}"${style}><v>${v}</v></c>`
            : `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(v)}</t></is></c>`;
        })
        .join('');
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
};

/** Excel sheet names: max 31 chars, none of []:*?/\ */
const sheetName = (name: string) => name.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31);

export const toXlsx = (report: Report): Uint8Array => {
  const sheets: Array<{ name: string; rows: Array<Array<string | number>> }> = [
    { name: report.summaryTitle, rows: [['', ''], ...report.summary.map(([k, v]) => [k, v])] },
    { name: report.checkinsTitle, rows: [[...report.checkinHeaders], ...report.checkins.map((r) => [...r])] },
    { name: report.tasksTitle, rows: [[...report.taskHeaders], ...report.tasks.map((r) => [r.date, r.kind, r.task, r.level, r.type, r.status, r.xp])] },
  ];
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets
    .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
    .join('')}</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets
    .map((s, i) => `<sheet name="${escapeXml(sheetName(s.name))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('')}</sheets></workbook>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
    .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
    .join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return createZip([
    { name: '[Content_Types].xml', data: ct },
    { name: '_rels/.rels', data: rels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
    { name: 'xl/styles.xml', data: styles },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s.rows) })),
  ]);
};

export const toDocx = (report: Report): Uint8Array => {
  const run = (text: string, opts: { bold?: boolean; size?: number; color?: string } = {}) =>
    `<w:r><w:rPr>${opts.bold ? '<w:b/>' : ''}${opts.color ? `<w:color w:val="${opts.color}"/>` : ''}${opts.size ? `<w:sz w:val="${opts.size}"/>` : ''}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
  const para = (text: string, opts: { bold?: boolean; size?: number; color?: string; spaceAfter?: number } = {}) =>
    `<w:p><w:pPr><w:spacing w:after="${opts.spaceAfter ?? 120}"/></w:pPr>${run(text, opts)}</w:p>`;
  const border = '<w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/>';
  const table = (headers: readonly string[], rows: ReadonlyArray<ReadonlyArray<string | number>>) =>
    `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${border}</w:tblBorders></w:tblPr>${[headers, ...rows]
      .map(
        (row, i) =>
          `<w:tr>${row
            .map((c) => `<w:tc><w:p>${run(String(c), { bold: i === 0, size: 18 })}</w:p></w:tc>`)
            .join('')}</w:tr>`,
      )
      .join('')}</w:tbl>`;
  const body = [
    para(report.title, { bold: true, size: 40, spaceAfter: 60 }),
    para(report.generatedAt, { color: '64748B', size: 18, spaceAfter: 240 }),
    para(report.summaryTitle, { bold: true, size: 28 }),
    table(['', ''], report.summary),
    para('', {}),
    para(report.checkinsTitle, { bold: true, size: 28 }),
    table(report.checkinHeaders, report.checkins),
    para('', {}),
    para(report.tasksTitle, { bold: true, size: 28 }),
    table(report.taskHeaders, report.tasks.map((r) => [r.date, r.kind, r.task, r.level, r.type, r.status, r.xp])),
    para('', {}),
    para(report.disclaimer, { color: '64748B', size: 18 }),
  ].join('');
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  return createZip([
    { name: '[Content_Types].xml', data: ct },
    { name: '_rels/.rels', data: rels },
    { name: 'word/document.xml', data: doc },
  ]);
};
