// app do breno: the .xlsx files, written and read back with no library: an .xlsx is a zip of XML files.
// Shared by the analysis (page.html) and by the simulations (a content script, before simulations.js).

const TIPO1 = { E: 'entrada', S: 'saída', D: 'diário', X: 'economia', C: 'gasto com cartão' };
// the app's colour of each type, as [text, background], and of the tags 1 to 8 (--tag-n of the light theme, in page.css)
const TINT = { E: ['3B753B', 'E4F1E4'], S: ['C11F1F', 'FCE5E5'], D: ['BE2674', 'FCE5F0'], X: ['4D7C0F', 'EEF8DB'], C: ['6D28D9', 'EDE5FD'] };
const TAGBG = ['E0E0E0', 'BEE0FF', 'F0F0B3', 'ADE695', 'FFB3B3', 'CCB8F2', 'FFCCD9', 'E8D5C2'];

// The bytes of a file. By way of a text: Firefox does not let a content script look inside a buffer made by the page
const bytesOf = blob => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => { const s = r.result, b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); ok(b); };
  r.onerror = () => no(r.error);
  r.readAsBinaryString(blob);
});

// ---------- xlsx ----------
// a cell is a value, or { v, s, f }: value, style name, formula (v is then the result already worked out)
const makeXlsx = (() => {
  const enc = new TextEncoder();
  const x = s => String(s).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const serial = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5) + 25569; // Excel counts days from 1899-12-30
  function cell(c, r, i) {
    const o = c !== null && typeof c === 'object' ? c : { v: c }, ref = col(i) + r, s = ` s="${Math.max(0, NAMES.indexOf(o.s || 'text'))}"`;
    const f = o.f ? `<f>${x(o.f)}</f>` : '', v = ['date', 'dater', 'month'].includes(o.s) && o.v ? serial(o.v) : o.v;
    if (v === null || v === undefined || v === '') return f ? `<c r="${ref}"${s} t="str">${f}<v></v></c>` : '';
    if (typeof v === 'number') return `<c r="${ref}"${s}>${f}<v>${Math.round(v * 1e6) / 1e6}</v></c>`;
    const txt = String(v); // Excel refuses the whole file if one cell passes 32.767 characters
    return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${x(txt.length > 32767 ? txt.slice(0, 32766) + '…' : txt)}</t></is></c>`;
  }
  // table: the titles are in the first row, stay on screen and get the filter arrows. left: columns that stay too.
  // tipo: the column with the types, coloured by rule so that an edited row changes colour. bar: [column, colour], bars behind the numbers
  function sheet({ rows, widths, table, tall, left = 0, tipo, bar, merge }, first) {
    const n = Math.max(...rows.map(r => r.length)), end = rows.length, pane = table && `<pane ${left ? `xSplit="${left}" ` : ''}ySplit="1" topLeftCell="${col(left)}2" activePane="${left ? 'bottomRight' : 'bottomLeft'}" state="frozen"/>`;
    const rule = (c, body) => end > 1 ? `<conditionalFormatting sqref="${c}2:${c}${end}">${body}</conditionalFormatting>` : '';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + `<sheetPr><tabColor rgb="FF${first ? 'FF5917' : '1D1F23'}"/></sheetPr><sheetViews><sheetView showGridLines="0" ${first ? 'tabSelected="1" ' : ''}workbookViewId="0">${pane || ''}</sheetView></sheetViews>`
      + `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
      + `<sheetData>${rows.map((r, i) => `<row r="${i + 1}"${table || tall ? ` ht="${table ? (i ? 21 : 34) : i ? 26 : 38}" customHeight="1"` : ''}>${r.map((c, j) => cell(c, i + 1, j)).join('')}</row>`).join('')}</sheetData>`
      + (table && end > 1 ? `<autoFilter ref="A1:${col(n - 1)}${end}"/>` : '')
      + (merge ? `<mergeCells count="1"><mergeCell ref="${merge}"/></mergeCells>` : '')
      + (tipo ? rule(tipo, Object.keys(TIPO1).map((k, i) => `<cfRule type="cellIs" dxfId="${i}" priority="${i + 1}" operator="equal"><formula>"${TIPO1[k]}"</formula></cfRule>`).join('')) : '')
      + (bar ? rule(bar[0], `<cfRule type="dataBar" priority="9"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FF${bar[1]}"/></dataBar></cfRule>`) : '') + '</worksheet>';
  }
  // the look of each kind of cell. c: text colour, bg: background, b: bold, sz: size, num: number format, al: alignment, line: colour of the line below
  const L = 'E7E7E8', MID = 'vertical="center"', WRAP = MID + ' wrapText="1"', PAD = ' horizontal="left" indent="1"', IN = MID + PAD, INK = '1D1F23', GREY = '6C7179';
  const LOOK = {
    text: { al: IN, line: L }, soft: { c: GREY, al: IN, line: L }, name: { b: 1, al: IN, line: L }, wrap: { c: GREY, al: WRAP + PAD, line: L },
    head: { b: 1, bg: 'F3F3F4', al: WRAP + PAD, line: INK }, headr: { b: 1, bg: 'F3F3F4', al: WRAP + ' horizontal="right"', line: INK }, title: { b: 1, sz: 20, c: 'FF5917', al: MID }, sub: { c: GREY, al: MID }, call: { b: 1, sz: 12, c: '9A3412', bg: 'FFE3D6', al: IN }, now: { b: 1, c: 'FF5917', al: IN, line: L },
    money: { num: 164, al: MID, line: L }, big: { num: 164, b: 1, al: MID, line: L }, date: { num: 165, al: IN, line: L }, dater: { num: 165, al: MID + ' horizontal="right"', line: L }, month: { num: 166, b: 1, al: IN, line: L }, pct: { num: 167, al: MID, line: L }, int: { num: 1, al: MID, line: L },
    calc: { c: '91949A', al: MID + ' horizontal="center"', line: L }, ign: { b: 1, bg: 'E7E7E8', al: MID + ' horizontal="center"', line: L }, headc: { b: 1, bg: 'F3F3F4', al: WRAP + ' horizontal="center"', line: INK },
  };
  // the types and the tags in the app's own colours. "tipo" shows a dot that is only drawing: the cell still says "saída"
  Object.entries(TINT).forEach(([k, [c, bg]]) => { LOOK['tipo' + k] = { b: 1, c, bg, num: 168, al: IN, line: L }; LOOK['head' + k] = { b: 1, c, bg, al: WRAP + ' horizontal="right"', line: c }; });
  TAGBG.forEach((bg, i) => { LOOK['tag' + (i + 1)] = { b: 1, bg, al: IN, line: 'FFFFFF' }; });
  const NAMES = Object.keys(LOOK);
  function styles(sym) {
    const fonts = ['<font><sz val="11"/><name val="Calibri"/></font>'], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
    const at = (list, xml) => { const i = list.indexOf(xml); return i < 0 ? list.push(xml) - 1 : i; };
    const xfs = NAMES.map(k => { const { c = INK, bg, b, sz = 11, num = 0, al, line } = LOOK[k];
      const f = at(fonts, `<font>${b ? '<b/>' : ''}<sz val="${sz}"/><color rgb="FF${c}"/><name val="Calibri"/></font>`), g = bg ? at(fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${bg}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
      const e = line ? at(borders, `<border><left/><right/><top/><bottom style="thin"><color rgb="FF${line}"/></bottom><diagonal/></border>`) : 0;
      return `<xf numFmtId="${num}" fontId="${f}" fillId="${g}" borderId="${e}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${al ? ` applyAlignment="1"><alignment ${al}/></xf>` : '/>'}`; });
    const list = (tag, l) => `<${tag} count="${l.length}">${l.join('')}</${tag}>`, fmt = [`"${sym}" #,##0.00;[Red]-"${sym}" #,##0.00`, 'dd/mm/yyyy', 'mm/yyyy', '0.0%;[Red]-0.0%', '"●  "@'];
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + list('numFmts', fmt.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${x(f)}"/>`)) + list('fonts', fonts) + list('fills', fills) + list('borders', borders)
      + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' + list('cellXfs', xfs) + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
      + list('dxfs', Object.keys(TIPO1).map(k => `<dxf><font><b/><color rgb="FF${TINT[k][0]}"/></font><fill><patternFill patternType="solid"><fgColor rgb="FF${TINT[k][1]}"/><bgColor rgb="FF${TINT[k][1]}"/></patternFill></fill></dxf>`)) + '</styleSheet>';
  }
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const deflate = b => new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).blob().then(bytesOf);
  async function zip(files) {
    const parts = [], dir = []; let at = 0;
    for (const [name, text] of files) {
      const raw = enc.encode(text), data = await deflate(raw), nm = enc.encode(name);
      const meta = new DataView(new ArrayBuffer(26)); // the fields the file header and the directory have in common
      [[0, 20], [2, 0x800], [4, 8], [6, 0], [8, 0x5C21]].forEach(([o, v]) => meta.setUint16(o, v, true)); // 0x5C21: 1 jan 2026
      meta.setUint32(10, crc(raw), true); meta.setUint32(14, data.length, true); meta.setUint32(18, raw.length, true); meta.setUint16(22, nm.length, true);
      const m = new Uint8Array(meta.buffer), off = new Uint8Array(new Uint32Array([at]).buffer);
      parts.push(new Uint8Array([80, 75, 3, 4]), m, nm, data);
      dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), m, new Uint8Array(10), off, nm);
      at += 30 + nm.length + data.length;
    }
    const size = dir.reduce((z, d) => z + d.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054B50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
    return new Blob([...parts, ...dir, end.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  return (sheets, sym) => {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    return zip([
      ['[Content_Types].xml', `${H}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name)}" sheetId="${i + 1}"${s.hidden ? ' state="hidden"' : ''} r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${P}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', styles(sym)],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s, !i)]),
    ]);
  };
})();

// The first column of each sheet, as text: [[cell, cell...], ...]. Also reads the file after Excel or
// Google Sheets saved it again, which move the texts to a list apart
async function readXlsx(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), files = new Map(), dec = new TextDecoder();
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054B50) end--;
  if (end < 0) throw new Error('not a zip');
  for (let n = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true); n > 0; n--) {
    const len = v.getUint16(at + 28, true), from = v.getUint32(at + 42, true), data = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true);
    files.set(dec.decode(bytes.subarray(at + 46, at + 46 + len)), { method: v.getUint16(at + 10, true), raw: bytes.subarray(data, data + v.getUint32(at + 20, true)) });
    at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  const all = (n, tag) => [...n.getElementsByTagNameNS('*', tag)];
  const xml = async f => new DOMParser().parseFromString(f.method ? await new Response(new Blob([f.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : dec.decode(f.raw), 'text/xml');
  const list = files.has('xl/sharedStrings.xml') ? all(await xml(files.get('xl/sharedStrings.xml')), 'si').map(n => n.textContent) : [];
  const out = [];
  for (const [name, f] of files) if (/^xl\/worksheets\/[^/]+\.xml$/.test(name)) {
    out.push(all(await xml(f), 'row').map(r => all(r, 'c')[0]).filter(Boolean).map(c => (c.getAttribute('t') === 's' ? list[Number(c.textContent)] ?? '' : c.textContent)));
  }
  return out;
}
