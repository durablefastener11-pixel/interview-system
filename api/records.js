const { RESULTS, DETAILS, quote, SHEET_ID, titles, values, candidatesTab, colLetter, deleteRows, ensureResults, ensureDetails, route } = require('../lib/sheets');

const cell = (x) => (x === undefined || x === null ? '' : x);
const bad = (res, code, msg) => res.status(code).json({ error: msg });

// Admin: edit or delete saved data.
// POST { type:'interview', op:'update'|'delete', row, expect:{savedAt,candidate}, values?, details? }
// POST { type:'candidate', op:'add'|'update'|'delete', row?, nameCol?, expectName?, values?, changes? }
// Every edit/delete re-checks that the row still holds the same record, so a stale screen cannot hit the wrong row.
module.exports = route(async (req, res, s) => {
  if (req.method !== 'POST') return bad(res, 405, 'Use POST');
  const b = req.body || {};

  if (b.type === 'interview') {
    const row = Number(b.row);
    if (!(row >= 2) || !b.expect) return bad(res, 400, 'Row and expect are required.');
    const cur = ((await values(s, RESULTS, `A${row}:AA${row}`))[0]) || [];
    if (cur[0] !== b.expect.savedAt || cur[1] !== b.expect.candidate) return bad(res, 409, 'This record changed or moved. Refresh the data and try again.');
    const det = await values(s, DETAILS, 'A1:C20000').catch(() => []);
    const oldDetails = [];
    det.forEach((r, i) => { if (i > 0 && r[0] === cur[0] && r[1] === cur[1] && r[2] === cur[2]) oldDetails.push(i + 1); });

    if (b.op === 'delete') {
      await deleteRows(s, RESULTS, [row]);
      await deleteRows(s, DETAILS, oldDetails);
      return res.json({ ok: true });
    }
    if (b.op === 'update') {
      if (!Array.isArray(b.values) || b.values.length < 14) return bad(res, 400, 'Invalid values.');
      await s.spreadsheets.values.update({ spreadsheetId: SHEET_ID, range: `${quote(RESULTS)}!A${row}`, valueInputOption: 'RAW', requestBody: { values: [b.values.map(cell)] } });
      await deleteRows(s, DETAILS, oldDetails);
      if (Array.isArray(b.details) && b.details.length) {
        await ensureDetails(s);
        await s.spreadsheets.values.append({
          spreadsheetId: SHEET_ID, range: `${quote(DETAILS)}!A1`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
          requestBody: { values: b.details.map((d) => [b.values[0], b.values[1], b.values[2], ...d.map(cell)]) },
        });
      }
      return res.json({ ok: true });
    }
    return bad(res, 400, 'Unknown operation.');
  }

  if (b.type === 'candidate') {
    const tab = await candidatesTab(s, await titles(s));
    if (b.op === 'add') {
      if (!Array.isArray(b.values) || !b.values.some((x) => String(x || '').trim())) return bad(res, 400, 'Enter at least one value.');
      await s.spreadsheets.values.append({ spreadsheetId: SHEET_ID, range: `${quote(tab)}!A1`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: [b.values.map(cell)] } });
      return res.json({ ok: true });
    }
    const row = Number(b.row), nameCol = Number(b.nameCol);
    if (!(row >= 2) || !(nameCol >= 0)) return bad(res, 400, 'Row and name column are required.');
    const cur = ((await values(s, tab, `A${row}:CZ${row}`))[0]) || [];
    if (String(cur[nameCol] || '').trim() !== String(b.expectName || '').trim()) return bad(res, 409, 'This candidate changed or moved. Refresh the data and try again.');
    if (b.op === 'delete') { await deleteRows(s, tab, [row]); return res.json({ ok: true }); }
    if (b.op === 'update') {
      // only the cells that changed are written, so formulas in other columns are never overwritten
      const data = Object.entries(b.changes || {}).filter(([k]) => Number(k) >= 0 && Number(k) < 104)
        .map(([k, v]) => ({ range: `${quote(tab)}!${colLetter(Number(k))}${row}`, values: [[cell(v)]] }));
      if (!data.length) return res.json({ ok: true, changed: 0 });
      await s.spreadsheets.values.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { valueInputOption: 'RAW', data } });
      return res.json({ ok: true, changed: data.length });
    }
    return bad(res, 400, 'Unknown operation.');
  }
  return bad(res, 400, 'Unknown type.');
}, { admin: true });
