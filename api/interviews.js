const { RESULTS, DETAILS, quote, SHEET_ID, values, ensureResults, ensureDetails, route } = require('../lib/sheets');

const cell = (x) => (x === undefined || x === null ? '' : x);

// GET  -> saved interviews;  POST -> append one finished interview (summary row + one row per question).
module.exports = route(async (req, res, s) => {
  if (req.method === 'GET') {
    let v = [];
    try { v = await values(s, RESULTS, 'A1:AA3000'); } catch (e) { /* tab not created yet */ }
    const keep = v.map((r, i) => ({ r, n: i + 1 })).slice(1).filter((o) => o.r.some((c) => c));
    return res.json({ headers: v[0] || [], rows: keep.map((o) => o.r), rowNums: keep.map((o) => o.n) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const b = req.body || {};
  const c = b.common || {}, p = b.position_ || {};
  const row = [
    b.savedAt, b.candidate, b.position, b.interviewer, b.start, b.end, b.minutes,
    b.total, b.maxAsked, b.percent, b.asked, b.decision, b.notes, JSON.stringify(b.scores || {}),
    b.overall, b.totalQuestions, b.maxAll,
    c.t, c.n, c.cnt, c.overall, c.pct,
    p.t, p.n, p.cnt, p.overall, p.pct,
  ].map(cell);
  await ensureResults(s);
  await s.spreadsheets.values.append({
    spreadsheetId: SHEET_ID, range: `${quote(RESULTS)}!A1`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] },
  });
  // Question-by-question marks, easy to filter in Google Sheets.
  if (Array.isArray(b.details) && b.details.length) {
    await ensureDetails(s);
    await s.spreadsheets.values.append({
      spreadsheetId: SHEET_ID, range: `${quote(DETAILS)}!A1`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
      requestBody: { values: b.details.map((d) => [b.savedAt, b.candidate, b.position, ...d.map(cell)]) },
    });
  }
  res.json({ ok: true });
});
