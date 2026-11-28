const { values, titles, norm, candidatesTab, positionTabs, positionsFor, route } = require('../lib/sheets');
const { getSettings } = require('../lib/settings');

// Picks a column by header text. Optional env override: NAME_COLUMN / POSITION_COLUMN.
function pick(headers, envName, tests, avoid, fallback) {
  if (envName) { const i = headers.findIndex((h) => norm(h) === norm(envName)); if (i >= 0) return i; }
  for (const re of tests) {
    const i = headers.findIndex((h) => re.test(h || '') && !(avoid && avoid.test(h || '')));
    if (i >= 0) return i;
  }
  return fallback;
}
const BAD = /emergency|reference|employer|company|school|college|institute|manager|family|reporting|designation|father|mother|spouse/i;

// Returns the form data plus, for each candidate, the positions they applied for.
module.exports = route(async (req, res, s) => {
  const all = await titles(s);
  const tab = await candidatesTab(s, all);
  const v = await values(s, tab);
  const headers = (v[0] || []).map((h) => String(h || ''));
  const keep = v.map((r, i) => ({ r, n: i + 1 })).slice(1).filter((o) => o.r.some((c) => c));
  const rows = keep.map((o) => o.r), rowNums = keep.map((o) => o.n);
  const st = await getSettings(s);
  const cols = {
    name: pick(headers, st.columns.name || process.env.NAME_COLUMN, [/^\s*(full|candidate|applicant)\s*name\s*$/i, /^\s*name\s*$/i, /name/i], BAD, 1),
    pos: pick(headers, st.columns.pos || process.env.POSITION_COLUMN, [/position/i, /applied/i, /\brole\b/i, /\bpost\b/i, /\bjob\b/i], null, 2),
    ts: pick(headers, st.columns.ts, [/timestamp|टाइमस्टैम्प/i], null, 0),
    phone: pick(headers, st.columns.phone, [/contact\s*(no|number)/i, /mobile/i, /phone/i, /whatsapp/i], /emergency|reference|reporting|employer/i, -1),
  };
  const tabs = positionTabs(all, tab);
  const positions = rows.map((r) => positionsFor(r[cols.pos], tabs));
  res.json({ tab, headers, rows, rowNums, cols, positions, positionTabs: tabs.map((t) => t.title) });
});
