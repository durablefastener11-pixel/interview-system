const { values, quote, SHEET_ID, ensureTab } = require('./sheets');

const SETTINGS = 'Portal Settings';

const DEFAULTS = {
  theme: { title: 'Interview Portal', subtitle: 'Candidates, pending and completed interviews, all in one place.', accent: '#1d4ed8', mode: 'auto', radius: 8, fontSize: 15 },
  lists: {
    decisions: [
      { name: 'Selected for next round', tone: 'ok' },
      { name: 'On hold / Called for trial', tone: 'wa' },
      { name: 'Rejected', tone: 'bad' },
      { name: 'Can be trained / entry level', tone: 'wa' },
    ],
    interviewers: [],
  },
  scoring: { max: 5, selectAt: 70, holdAt: 50, labels: ['Not answered', 'Poor', 'Below average', 'Average', 'Good', 'Excellent'] },
  fields: { items: [] },
  columns: { name: '', pos: '', ts: '', phone: '' },
};

const str = (v, d, n = 120) => (typeof v === 'string' ? v.slice(0, n) : d);
const num = (v, d, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const arr = (v) => (Array.isArray(v) ? v : []);

// Whitelists and clamps everything that comes from the admin panel.
function sanitize(i) {
  i = i || {};
  const D = DEFAULTS, t = i.theme || {}, sc = i.scoring || {}, c = i.columns || {};
  const dec = arr(i.lists && i.lists.decisions).map((x) => ({ name: str(x && x.name, '', 80).trim(), tone: ['ok', 'wa', 'bad', 'mu'].includes(x && x.tone) ? x.tone : 'mu' })).filter((x) => x.name).slice(0, 20);
  return {
    theme: {
      title: str(t.title, D.theme.title, 80).trim() || D.theme.title,
      subtitle: str(t.subtitle, D.theme.subtitle, 160),
      accent: /^#[0-9a-f]{6}$/i.test(t.accent) ? t.accent : D.theme.accent,
      mode: ['auto', 'light', 'dark'].includes(t.mode) ? t.mode : 'auto',
      radius: num(t.radius, 8, 0, 20),
      fontSize: num(t.fontSize, 15, 12, 20),
    },
    lists: {
      decisions: dec.length ? dec : D.lists.decisions,
      interviewers: arr(i.lists && i.lists.interviewers).map((x) => str(x, '', 60).trim()).filter(Boolean).slice(0, 100),
    },
    scoring: {
      max: Math.round(num(sc.max, 5, 1, 10)),
      selectAt: num(sc.selectAt, 70, 0, 100),
      holdAt: num(sc.holdAt, 50, 0, 100),
      labels: arr(sc.labels).slice(0, 11).map((x) => str(x, '', 40)),
    },
    fields: { items: arr(i.fields && i.fields.items).slice(0, 150).map((x) => ({ h: str(x && x.h, '', 200), label: str(x && x.label, '', 120), show: !(x && x.show === false) })).filter((x) => x.h) },
    columns: { name: str(c.name, '', 200), pos: str(c.pos, '', 200), ts: str(c.ts, '', 200), phone: str(c.phone, '', 200) },
  };
}

function merge(stored) {
  const out = {};
  for (const k of Object.keys(DEFAULTS)) out[k] = { ...DEFAULTS[k], ...((stored && stored[k]) || {}) };
  return sanitize(out);
}

let cache = null, cacheAt = 0;
async function getSettings(s) {
  if (cache && Date.now() - cacheAt < 15000) return cache;
  const stored = {};
  try {
    (await values(s, SETTINGS, 'A2:B50')).forEach((r) => { try { stored[r[0]] = JSON.parse(r[1]); } catch (e) { /* skip bad row */ } });
  } catch (e) { /* tab not created yet */ }
  cache = merge(stored); cacheAt = Date.now();
  return cache;
}

async function saveSettings(s, input) {
  const clean = sanitize(input);
  await ensureTab(s, SETTINGS, ['Key', 'Value']);
  await s.spreadsheets.values.clear({ spreadsheetId: SHEET_ID, range: `${quote(SETTINGS)}!A2:B50` });
  await s.spreadsheets.values.update({
    spreadsheetId: SHEET_ID, range: `${quote(SETTINGS)}!A2`, valueInputOption: 'RAW',
    requestBody: { values: Object.keys(DEFAULTS).map((k) => [k, JSON.stringify(clean[k])]) },
  });
  cache = clean; cacheAt = Date.now();
  return clean;
}

module.exports = { DEFAULTS, getSettings, saveSettings, sanitize };
