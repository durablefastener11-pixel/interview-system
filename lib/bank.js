const { values, quote, SHEET_ID, norm, ensureTab } = require('./sheets');

const BANK = 'Question Bank';
const BANK_HEADER = ['Position', 'Order', 'ID', 'Group', 'Section', 'QID', 'Question', 'Max', 'Active'];

const toItem = (r, max) => ({
  id: String(r[2] || ''), group: r[3] === 'position' ? 'position' : 'common', section: r[4] || 'General',
  qid: r[5] || '', text: r[6] || '', max: Number(r[7]) > 0 ? Number(r[7]) : max, active: String(r[8] || 'yes').toLowerCase() !== 'no',
});

// Saved questions for one position (admin-managed). includeInactive=true for the editor.
async function bankFor(s, position, max = 5, includeInactive = false) {
  const rows = await values(s, BANK, 'A2:I5000').catch(() => []);
  return rows.filter((r) => norm(r[0]) === norm(position) && r[6])
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((r) => toItem(r, max))
    .filter((q) => includeInactive || q.active);
}

async function bankCounts(s) {
  const rows = await values(s, BANK, 'A2:I5000').catch(() => []);
  const out = {};
  rows.forEach((r) => { if (r[0]) out[r[0]] = (out[r[0]] || 0) + 1; });
  return out;
}

// Replaces the whole block of one position. An empty list removes it (portal falls back to the position tab).
async function saveBank(s, position, items) {
  await ensureTab(s, BANK, BANK_HEADER);
  const all = await values(s, BANK, 'A2:I5000').catch(() => []);
  const others = all.filter((r) => norm(r[0]) !== norm(position));
  const mine = items.map((q, i) => [position, i + 1, q.id, q.group === 'position' ? 'position' : 'common', q.section || '', q.qid || '', q.text, q.max, q.active === false ? 'no' : 'yes']);
  const next = others.concat(mine);
  await s.spreadsheets.values.clear({ spreadsheetId: SHEET_ID, range: `${quote(BANK)}!A2:I5000` });
  if (next.length) await s.spreadsheets.values.update({ spreadsheetId: SHEET_ID, range: `${quote(BANK)}!A2`, valueInputOption: 'RAW', requestBody: { values: next } });
}

module.exports = { BANK, bankFor, bankCounts, saveBank };
