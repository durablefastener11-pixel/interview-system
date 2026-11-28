const { titles, values, norm, candidatesTab, positionTabs, route } = require('../lib/sheets');
const { parse, findTab } = require('../lib/parse');
const { bankFor, bankCounts, saveBank } = require('../lib/bank');
const { getSettings } = require('../lib/settings');

// Admin: manage the questions of each position.
//  GET                      -> positions that have saved questions (with counts)
//  GET ?position=X          -> saved questions of X (including inactive ones)
//  GET ?position=X&import=1 -> questions read from X's sheet tab (to start editing from them)
//  POST {position, rows}    -> replace X's saved questions (empty rows = remove, portal reads the tab again)
module.exports = route(async (req, res, s) => {
  const max = (await getSettings(s)).scoring.max;
  if (req.method === 'POST') {
    const b = req.body || {};
    const position = String(b.position || '').trim();
    if (!position) return res.status(400).json({ error: 'Position is required.' });
    const used = new Set();
    const items = (Array.isArray(b.rows) ? b.rows : []).slice(0, 500)
      .filter((q) => q && String(q.text || '').trim())
      .map((q, i) => {
        let id = String(q.id || '').trim().slice(0, 40) || `n${Date.now().toString(36)}${i}`;
        while (used.has(id)) id += '_';
        used.add(id);
        return { id, group: q.group === 'position' ? 'position' : 'common', section: String(q.section || '').trim().slice(0, 200), qid: String(q.qid || '').trim().slice(0, 30), text: String(q.text).trim().slice(0, 2000), max: Math.min(100, Math.max(1, Math.round(Number(q.max) || max))), active: q.active !== false };
      });
    await saveBank(s, position, items);
    return res.json({ ok: true, count: items.length });
  }
  const position = String(req.query.position || '').trim();
  if (!position) return res.json({ positions: await bankCounts(s) });
  if (req.query.import) {
    const all = await titles(s);
    const tabs = positionTabs(all, await candidatesTab(s, all).catch(() => ''));
    const t = findTab(tabs, position);
    if (!t) return res.json({ rows: [], tab: null, error: `No sheet tab found for "${position}".` });
    const rows = parse(await values(s, t.title, 'A1:BZ800'), max).map((q) => ({ ...q, active: true }));
    return res.json({ rows, tab: t.title });
  }
  res.json({ rows: await bankFor(s, position, max, true) });
}, { admin: true });
