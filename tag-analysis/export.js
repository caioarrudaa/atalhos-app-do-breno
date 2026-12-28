// app do breno: análise, "exportar": the menu, and the Excel and CSV files. The PDF is in shared.js.
// Everything is made in this page, with no library and no request: an .xlsx is a zip of XML files.
// Excel: explanations, totals and movements in one file, for a person or an AI. CSV: only the movements.

const TIPO1 = { E: 'entrada', S: 'saída', D: 'diário', X: 'economia', C: 'gasto com cartão' };
// the app's colour of each type, as [text, background], and of the tags 1 to 8 (--tag-n of the light theme, in page.css)
const TINT = { E: ['3B753B', 'E4F1E4'], S: ['C11F1F', 'FCE5E5'], D: ['BE2674', 'FCE5F0'], X: ['4D7C0F', 'EEF8DB'], C: ['6D28D9', 'EDE5FD'] };
const TAGBG = ['E0E0E0', 'BEE0FF', 'F0F0B3', 'ADE695', 'FFB3B3', 'CCB8F2', 'FFCCD9', 'E8D5C2'];

// ---------- xlsx ----------
// a cell is a value, or { v, s, f }: value, style name, formula (v is then the result already worked out)
const makeXlsx = (() => {
  const enc = new TextEncoder();
  const x = s => String(s).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const serial = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5) + 25569; // Excel counts days from 1899-12-30
  function cell(c, r, i) {
    const o = c !== null && typeof c === 'object' ? c : { v: c }, ref = col(i) + r, s = ` s="${Math.max(0, NAMES.indexOf(o.s || 'text'))}"`;
    const f = o.f ? `<f>${x(o.f)}</f>` : '', v = (o.s === 'date' || o.s === 'month') && o.v ? serial(o.v) : o.v;
    if (v === null || v === undefined || v === '') return f ? `<c r="${ref}"${s} t="str">${f}<v></v></c>` : '';
    if (typeof v === 'number') return `<c r="${ref}"${s}>${f}<v>${Math.round(v * 1e6) / 1e6}</v></c>`;
    const txt = String(v); // Excel refuses the whole file if one cell passes 32.767 characters
    return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${x(txt.length > 32767 ? txt.slice(0, 32766) + '…' : txt)}</t></is></c>`;
  }
  // table: the titles are in the first row, stay on screen and get the filter arrows. left: columns that stay too.
  // tipo: the column with the types, coloured by rule so that an edited row changes colour. bar: [column, colour], bars behind the numbers
  function sheet({ rows, widths, table, tall, left = 0, tipo, bar }, first) {
    const n = Math.max(...rows.map(r => r.length)), end = rows.length, pane = table && `<pane ${left ? `xSplit="${left}" ` : ''}ySplit="1" topLeftCell="${col(left)}2" activePane="${left ? 'bottomRight' : 'bottomLeft'}" state="frozen"/>`;
    const rule = (c, body) => end > 1 ? `<conditionalFormatting sqref="${c}2:${c}${end}">${body}</conditionalFormatting>` : '';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + `<sheetPr><tabColor rgb="FF${first ? 'FF5917' : '1D1F23'}"/></sheetPr><sheetViews><sheetView showGridLines="0" ${first ? 'tabSelected="1" ' : ''}workbookViewId="0">${pane || ''}</sheetView></sheetViews>`
      + `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
      + `<sheetData>${rows.map((r, i) => `<row r="${i + 1}"${table || tall ? ` ht="${table ? (i ? 21 : 34) : i ? 26 : 38}" customHeight="1"` : ''}>${r.map((c, j) => cell(c, i + 1, j)).join('')}</row>`).join('')}</sheetData>`
      + (table && end > 1 ? `<autoFilter ref="A1:${col(n - 1)}${end}"/>` : '')
      + (tipo ? rule(tipo, Object.keys(TIPO1).map((k, i) => `<cfRule type="cellIs" dxfId="${i}" priority="${i + 1}" operator="equal"><formula>"${TIPO1[k]}"</formula></cfRule>`).join('')) : '')
      + (bar ? rule(bar[0], `<cfRule type="dataBar" priority="9"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FF${bar[1]}"/></dataBar></cfRule>`) : '') + '</worksheet>';
  }
  // the look of each kind of cell. c: text colour, bg: background, b: bold, sz: size, num: number format, al: alignment, line: colour of the line below
  const L = 'E7E7E8', MID = 'vertical="center"', WRAP = MID + ' wrapText="1"', PAD = ' horizontal="left" indent="1"', IN = MID + PAD, INK = '1D1F23', GREY = '6C7179';
  const LOOK = {
    text: { al: IN, line: L }, soft: { c: GREY, al: IN, line: L }, name: { b: 1, al: IN, line: L }, wrap: { c: GREY, al: WRAP + PAD, line: L },
    head: { b: 1, bg: 'F3F3F4', al: WRAP + PAD, line: INK }, headr: { b: 1, bg: 'F3F3F4', al: WRAP + ' horizontal="right"', line: INK }, title: { b: 1, sz: 20, c: 'FF5917', al: MID }, sub: { c: GREY, al: MID }, now: { b: 1, c: 'FF5917', al: IN, line: L },
    money: { num: 164, al: MID, line: L }, big: { num: 164, b: 1, al: MID, line: L }, date: { num: 165, al: IN, line: L }, month: { num: 166, b: 1, al: IN, line: L }, pct: { num: 167, al: MID, line: L }, int: { num: 1, al: MID, line: L },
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
  const deflate = b => new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(a => new Uint8Array(a));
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
      ['xl/workbook.xml', `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${P}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', styles(sym)],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s, !i)]),
    ]);
  };
})();

// ---------- the data ----------
const CODE = { 'R$': 'BRL', $: 'USD', '€': 'EUR', '£': 'GBP' };
const isoMonth = a => `${Math.floor(a / 12)}-${pad2(a % 12 + 1)}`;
const brDate = iso => iso.split('-').reverse().join('/');
const JOIN = '; '; // between the tags of one movement: a tag name can have a comma

const calcCell = on => ({ v: on ? 'calcular' : 'ignorar', s: on ? 'calc' : 'ign' }); // the app's own words
// D: the page's data. items: rows of D.m in the period. extra: more columns, as [title, row => text, explanation]
// out: row => true when the user left its tags out of the diário médio, in the análise
function movTable(D, items, extra = [], out = () => false) {
  const groups = (() => { try { return JSON.parse(localStorage.getItem(lsKey('groups'))) || []; } catch { return []; } })();
  const inG = new Map(); groups.forEach(g => g.tags.forEach(t => inG.set(t, g.name)));
  const cols = [
    ['data', r => ({ v: r[0], s: 'date' }), 'dia da movimentação.', 12],
    ['mês', r => ({ v: r[0].slice(0, 7), s: 'soft' }), 'ano e mês da data (aaaa-mm), para agrupar.', 10],
    ['tipo', r => ({ v: TIPO1[r[1]], s: 'tipo' + r[1] }), 'entrada, saída, diário, economia ou gasto com cartão.', 18],
    ['descrição', r => r[2] || '', 'o texto escrito no app.', 38],
    ['valor', r => ({ v: r[3], s: 'big' }), 'sempre como está no app, sem sinal de menos para gastos: quem diz se o dinheiro entrou ou saiu é o tipo.', 15],
    ['tags', r => r[4].map(i => D.tags[i][0]).join(JOIN), 'todas as tags da movimentação, separadas por ponto e vírgula. vazio: sem tag.', 34],
    ['grupos', r => [...new Set(r[4].map(i => inG.get(D.tags[i][2])).filter(Boolean))].join(JOIN), 'os grupos dessas tags, criados na análise em "gerir grupos".', 24],
    ['situação', r => ({ v: r[0] > D.today ? 'prevista' : 'realizada', s: 'soft' }), `"realizada": com data até ${brDate(D.today)}, o dia da exportação. "prevista": já lançada no app, com data depois disso. não é a previsão de diário, que é uma estimativa e não aparece aqui.`, 12],
    ...CONTA.map(k => [k, r => calcCell(conta(D, r[4], k) && !(k === 'diário médio' && out(r))),
      `"calcular" ou "ignorar" em ${k}, como nas configurações avançadas da tag no app. com várias tags, só é "ignorar" se todas estiverem assim. sem tag: "calcular".${k === 'diário médio' ? ' o filtro do diário médio da análise também conta: basta uma tag desmarcada nele para ser "ignorar".' : ''}`, 14]),
    ...extra.map(e => [...e, 20]),
  ];
  return { cols, items: [...items].sort((p, q) => p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0), groups: inG };
}
const plain = c => c !== null && typeof c === 'object' ? c.v : c;
// Opens right in Excel and Google Sheets set to Portuguese: ";" between the columns and a comma in the numbers.
// A text that starts like a formula gets a ' in front, so a description is never run as one
function movCsv({ cols, items }) {
  const q = v => { const s = typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&"); return /[",;\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [[...cols.map(c => c[0]), 'moeda'], ...items.map(r => [...cols.map(c => plain(c[1](r))), CODE[SYM]])];
  return new Blob(['\uFEFF' + lines.map(l => l.map(q).join(';')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
}
const right = v => ({ v, s: 'headr' }), headOf = (v, k) => ({ v, s: 'head' + k }); // k: a type, for a title in its colour
const movSheet = t => ({ name: 'movimentações', table: true, tipo: 'C', widths: t.cols.map(c => c[3]), rows: [t.cols.map(([v]) => ({ v, s: v === 'valor' ? 'headr' : CONTA.includes(v) ? 'headc' : 'head' })), ...t.items.map(r => t.cols.map(c => c[1](r)))] });
// one row per tag. mine: the tag the page is about, left out of the list
function tagSheet(D, t, name, mine = -1) {
  const T = ['E', 'S', 'D', 'C', 'X'], by = new Map(), add = (i, r) => { if (!by.has(i)) by.set(i, { n: 0, E: 0, S: 0, D: 0, C: 0, X: 0 }); const o = by.get(i); o.n++; o[r[1]] += r[3]; };
  t.items.forEach(r => { const tags = r[4].filter(i => i !== mine); tags.length ? tags.forEach(i => add(i, r)) : add(-1, r); });
  const cost = o => o.S + o.D + o.C, m = v => ({ v, s: 'money' });
  const rows = [...by].sort((p, q) => (p[0] < 0) - (q[0] < 0) || cost(q[1]) - cost(p[1]) || q[1].E + q[1].X - p[1].E - p[1].X)
    .map(([i, o]) => [i < 0 ? { v: mine < 0 ? 'sem tag' : 'sem outra tag', s: 'name' } : { v: D.tags[i][0], s: 'tag' + (TAGBG[D.tags[i][1] - 1] ? D.tags[i][1] : 1) }, { v: i < 0 ? '-' : t.groups.get(D.tags[i][2]) || '-', s: 'soft' }, { v: o.n, s: 'int' }, { v: cost(o), s: 'big' }, ...T.map(k => m(o[k])), ...CONTA.map((k, n) => calcCell(i < 0 || D.tags[i][3][n]))]);
  return { name, table: true, left: 1, bar: ['D', 'FFC9B3'], widths: [32, 22, 16, 18, 15, 15, 15, 15, 15, ...CONTA.map(() => 14)], rows: [[...['tag', 'grupo'].map(v => ({ v, s: 'head' })), right('movimentações'), right('gastos'), headOf('entradas', 'E'), headOf('saídas', 'S'), headOf('diários', 'D'), headOf('gastos com cartão', 'C'), headOf('economias', 'X'), ...CONTA.map(v => ({ v, s: 'headc' }))], ...rows] };
}
// "leia-me": what a person, or an AI that never saw the app, needs to read the other sheets right
function readme(D, { title, period, sheets, facts, rules, cols, asks }) {
  const T = v => ({ v, s: 'title' }), B = v => ({ v, s: 'name' }), W = v => ({ v, s: 'wrap' }), H = (a, b) => [{ v: a, s: 'head' }, { v: b, s: 'head' }], two = l => l.map(([a, b]) => [B(a), W(b)]);
  return { name: 'leia-me', widths: [30, 110], rows: [
    [T(title)], [],
    ...two([['período', period], ['exportado em', `${brDate(D.today)}, com dados do app do breno lidos às ${D.pulledAt}`], ['moeda', `${CODE[SYM]} (${SYM})`], ...facts]), [],
    H('aba', 'o que tem'), ...two(sheets), [],
    H('conceito', 'como é calculado'), ...two(rules), [],
    H('coluna de movimentações', 'o que significa'), ...two(cols.map(c => [c[0], c[2]])), [],
    H('para enviar a uma IA', 'anexe este arquivo e peça, por exemplo'), ...asks.map((a, i) => [B(`ideia ${i + 1}`), W(a)]),
  ] };
}
const MOV = c => `'movimentações'!$${c}:$${c}`;
// sum of the movements of a month: r is the row of the month in "por mês", whose column A is its first day
const sumMonth = (tipo, r, flag = '') => `SUMIFS(${MOV('E')},${MOV('A')},">="&$A${r},${MOV('A')},"<"&EDATE($A${r},1),${MOV('C')},"${TIPO1[tipo]}"${flag})`;
// a "resumo": title, period, and one line per number, from row 5. list: [name, value cell, explanation, type]
const resumo = (title, period, list) => ({ name: 'resumo', tall: true, widths: [34, 20, 92], rows: [[{ v: title, s: 'title' }], [{ v: period, s: 'sub' }], [], [{ v: 'indicador', s: 'head' }, right('valor'), { v: 'como é calculado', s: 'head' }],
  ...list.map(([a, b, c, k]) => [{ v: a, s: k ? 'tipo' + k : 'name' }, { ...b, s: b.s === 'money' ? 'big' : b.s }, { v: c, s: 'wrap' }])] });
const situ = v => ({ v, s: v === 'atual' ? 'now' : 'soft' });
const until = D => `DATE(${D.today.split('-').map(Number).join(',')})`;
const COMUM = {
  tags: 'uma movimentação com mais de uma tag aparece em cada uma delas. por isso a soma das tags pode passar do total: para totais, some a aba movimentações.',
  tipos: 'entrada: dinheiro que entrou. saída: contas e gastos maiores. diário: gastos do dia a dia. gasto com cartão: compras no crédito. economia: dinheiro guardado, que não é gasto.',
  formulas: 'as células calculadas das abas resumo e por mês são fórmulas. se você mudar ou acrescentar uma linha em movimentações, elas acompanham. a aba de tags tem valores fixos.',
  conta: 'vêm das configurações avançadas de cada tag no app: saldos, performance, economizado, custo de vida e diário médio, cada uma em "calcular" ou "ignorar". com várias tags, a movimentação só fica de fora se todas estiverem em "ignorar".',
};

// the general page. ms: one { a, all, day } per month, from overview.js (all: every movement, day: only what counts in the diário médio)
function exportGeneral(D, { period, items, ms, prev, out, fora }) {
  const t = movTable(D, items, [], out);
  const cur = +D.today.slice(0, 4) * 12 + (+D.today.slice(5, 7) - 1), m = (v, f) => ({ v, f, s: 'money' }), p = (v, f) => ({ v, f, s: 'pct' }), n = v => ({ v, s: 'int' });
  // the columns of movimentações with "calcular": K economizado, L custo de vida, M diário médio
  const eco = `,${MOV('K')},"calcular"`, cv = `,${MOV('L')},"calcular"`, dm = `,${MOV('M')},"calcular",${MOV('A')},"<="&${until(D)}`;
  const H = ['mês', 'situação', 'entradas', 'saídas', 'diários', 'gastos com cartão', 'previsão de diário', 'custo de vida', 'balanço', 'economizado', 'balanço, % das entradas', 'economizado, % das entradas', 'dias até hoje', 'dias que faltam', 'diário médio', 'diário previsto'];
  const months = ms.map(({ a, all: o, day }, i) => { const r = i + 2, bal = o.E - o.V;
    return [{ v: isoMonth(a) + '-01', s: 'month' }, situ(a < cur ? 'passado' : a > cur ? 'futuro' : 'atual'),
      ...['E', 'S', 'D', 'C'].map(k => m(o[k], sumMonth(k, r, k === 'E' ? eco : cv))), m(o.prev, `N${r}*P${r}`), m(o.V, `SUM(D${r}:G${r})`), m(bal, `C${r}-H${r}`), m(o.X, sumMonth('X', r, eco)),
      p(o.E ? bal / o.E : '', `IF(C${r}=0,"",I${r}/C${r})`), p(o.E ? o.X / o.E : '', `IF(C${r}=0,"",J${r}/C${r})`), n(o.days), n(o.left),
      m(o.days ? day.paidD / o.days : '', `IF(M${r}=0,"",${sumMonth('D', r, dm)}/M${r})`), m(prev)]; });
  const S = k => ms.reduce((z, x) => z + x.all[k], 0), E = S('E'), V = S('V'), X = S('X'), days = S('days'), paid = ms.reduce((z, x) => z + x.day.paidD, 0), col = c => ms.length ? `SUM('por mês'!${c}2:${c}${ms.length + 1})` : '0';
  const list = [['entradas', m(E, col('C')), 'soma das entradas.', 'E'],
      ['saídas', m(S('S'), col('D')), 'soma das saídas.', 'S'],
      ['diários', m(S('D'), col('E')), 'soma dos diários, inclusive os já lançados para datas futuras.', 'D'],
      ['gastos com cartão', m(S('C'), col('F')), 'soma dos gastos com cartão.', 'C'],
      ['previsão de diário', m(S('prev'), col('G')), 'diário previsto × dias futuros do período.'],
      ['custo de vida', m(V, 'SUM(B6:B9)'), 'saídas + diários + gastos com cartão + previsão de diário.'],
      ['balanço', m(E - V, 'B5-B10'), 'entradas - custo de vida, antes das economias. negativo: gastou mais do que entrou.'],
      ['balanço, % das entradas', p(E ? (E - V) / E : '', 'IF(B5=0,"",B11/B5)'), 'balanço ÷ entradas.'],
      ['economizado', m(X, col('J')), 'soma das economias.', 'X'],
      ['economizado, % das entradas', p(E ? X / E : '', 'IF(B5=0,"",B13/B5)'), 'economizado ÷ entradas.'],
      ['diário médio', m(days ? paid / days : '', `IF(${col('M')}=0,"",SUMIFS(${MOV('E')},${MOV('C')},"${TIPO1.D}"${dm})/${col('M')})`), 'diários que entram no diário médio ÷ dias do período até hoje.'],
      ['diário previsto', m(prev), 'o valor por dia da sua previsão de diário no app.'],
    ];
  const cut = /^\d\d\//.test(period) && customPeriod.cuts(); // a custom period is named by its dates
  return { t, sheets: () => [
    readme(D, { title: 'análise do app do breno', period, cols: t.cols,
      facts: [['movimentações', `${items.length}`], ['diário previsto', `${SYM} ${prev.toFixed(2).replace('.', ',')} por dia`], ['diário médio, tags de fora', fora.length ? fora.join(JOIN) : 'nenhuma: conta todas as tags']],
      sheets: [['resumo', 'os totais do período, cada um com a conta que o formou.'], ['por mês', 'uma linha por mês, com os mesmos cálculos. a primeira coluna é o dia 1 do mês.'], ['por tag', 'quanto passou por cada tag, por tipo.'], ['movimentações', 'uma linha por movimentação do período. é a fonte de tudo.']],
      rules: [['tipos', COMUM.tipos], ['custo de vida', 'saídas + diários + gastos com cartão + previsão de diário dos dias futuros do período.'], ['previsão de diário', 'uma estimativa, não uma movimentação: diário previsto × dias que faltam no período. não aparece na aba movimentações.'], ['balanço', 'entradas - custo de vida. as economias não são descontadas: guardar é uma decisão sobre o que sobrou.'], ['diário médio', 'diários até hoje ÷ dias até hoje. os dias contam a partir do primeiro mês com movimentações no app.'], ['meses futuros', 'têm só o que já foi lançado, mais a previsão de diário. não compare com meses passados como se estivessem completos.'],
        ...(cut ? [['período personalizado', 'o primeiro e o último mês contam só os dias dentro do período escolhido.']] : []), ['calcular e ignorar', COMUM.conta + ' aqui, entradas e economias seguem economizado, e os gastos seguem custo de vida.'], ['por tag', COMUM.tags], ['fórmulas', COMUM.formulas]],
      asks: ['quais gastos mais cresceram nos últimos meses e o que explica o aumento?', 'em que meses gastei por dia mais do que o previsto, e em quais tags?', 'onde eu poderia economizar sem mexer nas contas fixas?'] }),
    resumo('análise', period, list),
    { name: 'por mês', table: true, left: 1, widths: [11, 11, ...Array(14).fill(15)], rows: [H.map((v, i) => i < 2 ? { v, s: 'head' } : { 2: headOf(v, 'E'), 3: headOf(v, 'S'), 4: headOf(v, 'D'), 5: headOf(v, 'C'), 9: headOf(v, 'X') }[i] || right(v)), ...months] },
    tagSheet(D, t, 'por tag'), movSheet(t)] };
}

// the page of one tag. months: [first, last] of its chart, w: the highlighted dates, or empty
function exportTag(D, { tag, period, items, months, w }) {
  const has = w[0] && w[1], cost = r => 'SDC'.includes(r[1]);
  const t = movTable(D, items, has ? [['período destacado', r => r[0] < w[0] ? 'antes' : r[0] > w[1] ? 'depois' : 'durante', `posição em relação às datas destacadas na análise: ${brDate(w[0])} a ${brDate(w[1])}.`]] : []);
  const m = (v, f) => ({ v, f, s: 'money' }), sum = f => items.filter(f).reduce((z, r) => z + r[3], 0), cur = D.today.slice(0, 7);
  const rows = []; for (let a = months[0]; a <= months[1]; a++) { const ym = isoMonth(a), r = rows.length + 2, k = q => sum(x => x[1] === q && x[0].startsWith(ym)), [s, d, c, e, x] = ['S', 'D', 'C', 'E', 'X'].map(k);
    rows.push([{ v: ym + '-01', s: 'month' }, situ(ym < cur ? 'passado' : ym > cur ? 'futuro' : 'atual'), m(s, sumMonth('S', r)), m(d, sumMonth('D', r)), m(c, sumMonth('C', r)), m(s + d + c, `SUM(C${r}:E${r})`), m(e, sumMonth('E', r)), m(x, sumMonth('X', r))]); }
  const all = sum(cost), n = rows.length, col = c => n ? `SUM('por mês'!${c}2:${c}${n + 1})` : '';
  const paid = ['S', 'D', 'C'].map(k => `SUMIFS(${MOV('E')},${MOV('C')},"${TIPO1[k]}",${MOV('A')},"<="&${until(D)})`).join('+');
  const dur = q => ['S', 'D', 'C'].map(k => `SUMIFS(${MOV('E')},${MOV('C')},"${TIPO1[k]}",${MOV('N')},"${q}")`).join('+');
  const res = [['custo da tag', m(all, col('F')), 'saídas + diários + gastos com cartão com a tag, inclusive os já lançados para datas futuras.'],
    ['já pago', m(sum(r => cost(r) && r[0] <= D.today), paid), `a parte do custo com data até ${brDate(D.today)}.`],
    ['esperado', m(sum(r => cost(r) && r[0] > D.today), 'B5-B6'), 'a parte do custo já lançada com data depois disso.'],
    ...(n ? [['média por mês', m(all / n, `B5/${n}`), `custo da tag ÷ ${n} ${n === 1 ? 'mês' : 'meses'}, inclusive os sem gasto.`]] : []),
    ['entradas', m(sum(r => r[1] === 'E'), n ? col('G') : ''), 'entradas com a tag. não entram no custo.', 'E'], ['economias', m(sum(r => r[1] === 'X'), n ? col('H') : ''), 'economias com a tag. não entram no custo.', 'X'],
    ...(has ? [['custo durante o destaque', m(sum(r => cost(r) && r[0] >= w[0] && r[0] <= w[1]), dur('durante')), `gastos de ${brDate(w[0])} a ${brDate(w[1])}.`], ['custo depois do destaque', m(sum(r => cost(r) && r[0] > w[1]), dur('depois')), `gastos depois de ${brDate(w[1])}, como as parcelas de uma viagem.`]] : [])];
  return { t, sheets: () => [
    readme(D, { title: `análise de tag: ${D.tags[tag][0]}`, period, cols: t.cols, facts: [['tag', D.tags[tag][0]], ['movimentações', `${items.length}`], ...(has ? [['período destacado', `${brDate(w[0])} a ${brDate(w[1])}`]] : [])],
      sheets: [['resumo', 'os totais da tag no período, cada um com a conta que o formou.'], ['por mês', 'uma linha por mês. a primeira coluna é o dia 1 do mês.'], ['outras tags', 'as outras tags das mesmas movimentações.'], ['movimentações', 'uma linha por movimentação com a tag. é a fonte de tudo.']],
      rules: [['tipos', COMUM.tipos], ['custo da tag', 'saídas + diários + gastos com cartão. entradas e economias ficam de fora.'], ['só esta tag', 'este arquivo não tem o resto das finanças. para isso, exporte pela análise geral.'], ['meses futuros', 'têm só o que já foi lançado.'], ['outras tags', COMUM.tags], ['calcular e ignorar', COMUM.conta + ' o custo da tag soma tudo que tem a tag, também o que está em "ignorar".'], ['fórmulas', COMUM.formulas]],
      asks: ['em que foi gasto o dinheiro desta tag e como isso mudou mês a mês?', 'quais foram os maiores gastos e quais se repetem?'] }),
    resumo(D.tags[tag][0], period, res),
    { name: 'por mês', table: true, left: 1, widths: [11, 11, ...Array(6).fill(17)], rows: [[...['mês', 'situação'].map(v => ({ v, s: 'head' })), headOf('saídas', 'S'), headOf('diários', 'D'), headOf('gastos com cartão', 'C'), right('custo da tag'), headOf('entradas', 'E'), headOf('economias', 'X')], ...rows] },
    tagSheet(D, t, 'outras tags', tag), movSheet(t)] };
}

// ---------- the menu ----------
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
// id: the button. pdf(): opens the print page. data(): { t, sheets } of the period on screen. title(): the file's name
function exportMenu(id, { pdf, data, title }) {
  const b = document.getElementById(id), menu = document.createElement('div');
  menu.className = 'expmenu'; menu.id = id + 'Menu';
  menu.innerHTML = [['pdf', 'PDF', 'como está na tela', '#E62D2D', '<path d="M8.500 12.500h7M8.500 16h4.500"/>'], ['xlsx', 'Excel', 'para editar ou enviar a uma IA', '#529952', '<path d="M8 11.500h8v6.500H8zM12 11.500V18M8 14.750h8"/>'], ['csv', 'CSV', 'só as movimentações', 'var(--muted)', '<path d="M8.500 12.500h.01M12 12.500h.01M15.500 12.500h.01M8.500 16.500h.01M12 16.500h.01M15.500 16.500h.01" stroke-width="2.200"/>']]
    .map(([k, n, d, c, mark]) => `<button data-exp="${k}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" style="stroke:${c}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5"/>${mark}</svg><div><b>${n}</b><span>${d}</span></div></button>`).join('');
  b.after(menu); b.setAttribute('aria-controls', menu.id);
  const show = on => { menu.classList.toggle('show', on); b.setAttribute('aria-expanded', on); };
  show(false);
  b.addEventListener('click', () => show(!menu.classList.contains('show')));
  document.addEventListener('click', e => { if (!b.contains(e.target) && !menu.contains(e.target)) show(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('show')) { show(false); b.focus(); } });
  menu.addEventListener('click', async e => {
    const k = e.target.closest('[data-exp]')?.dataset.exp; if (!k) return;
    show(false); b.focus();
    try {
      if (k === 'pdf') return pdf();
      const d = data(), name = title().replace(/[\\/:*?"<>|]/g, '-').trim() + '.' + k;
      download(k === 'csv' ? movCsv(d.t) : await makeXlsx(d.sheets(), SYM), name);
    } catch (err) { console.error(err); notice(`não deu para exportar o ${{ pdf: 'PDF', xlsx: 'Excel', csv: 'CSV' }[k]}. tente com um período menor.`); }
  });
}
