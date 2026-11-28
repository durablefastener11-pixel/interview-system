const { titles, values, norm, candidatesTab, positionTabs, route } = require('../lib/sheets');
const { parse, findTab } = require('../lib/parse');
const { bankFor } = require('../lib/bank');
const { getSettings } = require('../lib/settings');

// GET /api/questions?position=Accountant
//   1) questions saved in the admin panel ("Question Bank" tab), else
//   2) the position tab named like the position (read in your interview-sheet layout).
// GET /api/questions (no position) -> list of position tab names.
module.exports = route(async (req, res, s) => {
  const all = await titles(s);
  const ctab = await candidatesTab(s, all).catch(() => '');
  const tabs = positionTabs(all, ctab);
  const position = String(req.query.position || '').trim();
  if (!norm(position)) return res.json({ positions: tabs.map((t) => t.name) });

  const max = (await getSettings(s)).scoring.max;
  if (all.includes('Question Bank')) {
    const saved = await bankFor(s, position, max);
    if (saved.length) return res.json({ tab: 'Question Bank', source: 'bank', questions: saved });
  }
  const t = findTab(tabs, position);
  if (!t) return res.json({ tab: null, questions: [], error: `No questions found for "${position}". Add them in Admin > Questions, or create a tab with exactly that name. Tabs I can see: ${tabs.map((x) => x.title).join(', ') || 'none'}.` });

  const questions = parse(await values(s, t.title, 'A1:BZ800'), max);
  res.json({ tab: t.title, source: 'tab', questions });
});
module.exports.parse = parse;
